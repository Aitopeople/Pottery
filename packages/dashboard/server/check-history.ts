import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sha256, type LockEntry, type VerificationCase } from "@ptry/core";
import { caseSource, installedTargets, type CaseLink } from "./case-links.js";
import { expectedLabels } from "./case-schedule.js";
import type { CheckView, Observation, ReviewDecision } from "./check-view.js";
import type { Condition, VerifyRun } from "./verify.js";

interface CheckHistory {
  selected: string[];
  targets?: Record<string, string[]>;
  records: Observation[];
}

const nonempty = (s: unknown): s is string => typeof s === "string" && !!s.trim();
const dated = (s: unknown) => nonempty(s) && Number.isFinite(Date.parse(s));

export function readChecks(root: string): CheckHistory {
  const path = join(root, ".pottery/cache/verification/checks.json");
  if (existsSync(path)) try {
    const data: CheckHistory = JSON.parse(readFileSync(path, "utf8"));
    if (Array.isArray(data.selected) && data.selected.every(nonempty) && Array.isArray(data.records) &&
        (data.targets === undefined || data.targets && Object.values(data.targets).every(ids => Array.isArray(ids) && ids.every(nonempty))) &&
        data.records.every(r => r && [r.caseId, r.checkId, r.target, r.condition, r.expected, r.actual, r.environment].every(nonempty) &&
          dated(r.at) && ["passed", "failed", "unavailable"].includes(r.status) && typeof r.screenshot === "string" &&
          typeof r.reused === "boolean" && (r.source === undefined || nonempty(r.source)))) return data;
  } catch { /* A damaged cache is never a pass. */ }
  return { records: [], selected: [] };
}

/** Keep separate observations per target and condition. A render without a probe has no result. */
export function recordChecks(root: string, runs: VerifyRun[], conditions: Condition[], links: CaseLink[]): CheckHistory {
  const key = (r: Pick<Observation, "checkId" | "target" | "condition">) => JSON.stringify([r.checkId, r.target, r.condition]);
  const records = new Map(readChecks(root).records.map(r => [key(r), r]));
  const byCase = new Map(links.map(link => [link.id, link]));
  const selected = links.flatMap(link => link.checks?.filter(c =>
    c.targets.length || c.method === "unit" || c.validator === "contextual-review" && !link.targets.length
  ).map(c => c.id) ?? []);
  const byLabel = new Map(conditions.map(c => [c.label, c]));
  const byTarget = new Map<string, string[]>();
  for (const link of links) for (const check of link.checks ?? []) {
    if (check.validator !== "case-probe") continue;
    for (const target of check.targets) byTarget.set(target, [...byTarget.get(target) ?? [], check.id]);
  }
  for (const run of runs) {
    const c = byLabel.get(run.condition);
    if (!c) continue;
    // A more recent render that failed before the probe cannot leave an old pass on screen.
    for (const id of byTarget.get(run.target) ?? []) {
      const k = key({ checkId: id, target: run.target, condition: c.label });
      if (records.get(k)?.status === "passed") records.delete(k);
    }
    for (const r of run.caseResults ?? []) {
      const link = byCase.get(r.caseId);
      const check = link?.checks?.find(check => check.id === r.checkId && check.validator === "case-probe" && check.targets.includes(run.target));
      if (!link || !check) continue;
      const record: Observation = { ...r, source: link.source, expected: check.expected, target: run.target,
        condition: c.label, environment: [c.engine, c.lang, c.viewport + "px", c.colorScheme, c.input, c.motion].join(" · "),
        screenshot: run.screenshot, reused: !!run.reused };
      records.set(key(record), record);
    }
  }
  const targets = Object.fromEntries(links.flatMap(link => link.checks?.filter(c => c.validator === "case-probe")
    .map(c => [c.id, c.targets]) ?? []));
  return { records: [...records.values()], selected, targets };
}

type SavedReview = ReviewDecision & { at: string; scope: string };
const validNote = (s: unknown) => nonempty(s) && s.length <= 1000;
function validReview(r: ReviewDecision) {
  return r && nonempty(r.id) && nonempty(r.revision) &&
    ["confirmed", "observed", "reopen"].includes(r.outcome) && validNote(r.note) && validNote(r.environment);
}

/** Invalid review files must not be overwritten. */
export function readReviews(before: string | undefined): SavedReview[] | undefined {
  if (before === undefined) return [];
  try {
    const file = JSON.parse(before);
    if (file?.version === 1 && Array.isArray(file.history) &&
        file.history.every((r: SavedReview) => validReview(r) && dated(r.at) && nonempty(r.scope))) return file.history;
  } catch { /* Keep the original intact. */ }
}

/** A decision never overrides automatic evidence or another reviewer's later choice. */
export function reviewUpdate(before: string | undefined, request: ReviewDecision, view: CheckView | undefined) {
  const history = readReviews(before);
  if (!history || !validReview(request) || !view?.revision || request.revision !== view.revision ||
      !view.scope || (request.outcome === "observed" && view.reviewer !== "agent")) return;
  const { id, revision, note, environment, outcome } = request;
  history.push({ id, revision, outcome, note: note.trim(), environment: environment.trim(), scope: view.scope, at: new Date().toISOString() });
  return JSON.stringify({ version: 1, history }, null, 2) + "\n";
}

export function checkViews(root: string, entry: LockEntry | undefined, rows: VerificationCase[], stamp: string | undefined,
  history: CheckHistory, reviews: SavedReview[] | undefined, theme?: string) {
  const views: Record<string, CheckView> = {};
  if (!entry) return views;
  for (const row of rows) {
    if (!row.checks) continue;
    const source = stamp && history.records.some(r => r.caseId === row.id) ? caseSource(root, entry, row, stamp) : undefined;
    for (const check of row.checks) {
      const selected = history.selected.includes(check.id);
      const targets = installedTargets(Object.keys(entry.files), check.targets);
      const records = history.records.filter(r => r.caseId === row.id && r.checkId === check.id && targets.includes(r.target));
      const current = records.filter(r => source && source === r.source && r.expected === check.expected);
      const missing = check.validator === "case-probe" ? targets.flatMap(t => expectedLabels(row.id, check)
        .filter(label => !current.some(r => r.target === t && r.condition === label)).map(label => t + " · " + label)) : [];
      const view: CheckView = views[check.id] = { selected, source, records, missing, status: "missing" };
      if (selected && check.validator === "case-probe") {
        view.retry = targets.filter(t => history.targets?.[check.id]?.includes(t) &&
          (current.some(r => r.target === t && r.status === "failed") || missing.some(m => m.startsWith(t + " · "))));
      }
      if (check.method === "human" || check.method === "agent") {
        view.reviewer = check.method;
        view.status = "conditional";
        const previous = reviews?.findLast(r => r.id === check.id);
        if (previous) view.review = previous;
        // A speech/input review follows the implementation, not unrelated visual previews.
        const scope = check.method === "human" ? caseSource(root, {
          ...entry, files: Object.fromEntries(Object.entries(entry.files).filter(([f]) => !/\.stories\.[jt]sx?$/.test(f))),
        }, row) : caseSource(root, entry, row, theme);
        if (!scope || !reviews) {
          view.status = previous ? "stale" : "missing";
          continue;
        }
        view.scope = scope;
        view.revision = sha256(JSON.stringify([scope, previous]));
        if (previous?.scope === scope && previous.outcome !== "reopen") view.status = previous.outcome;
        else if (selected || previous) view.status = check.method;
      } else if (current.some(r => r.status === "failed")) view.status = "failed";
      else if (current.some(r => r.status === "unavailable")) view.status = "unavailable";
      else if (!current.length && records.length) view.status = "stale";
      else if (current.length && !missing.length && targets.length === check.targets.length) view.status = "passed";
    }
  }
  return views;
}

/** A source run is historical context only. Never promote it to an app pass. */
export function sourceRuns(system: string, rows: VerificationCase[]) {
  const runs: Record<string, { at: string; result: "passed" | "failed" | "missing" }> = {};
  for (const row of rows) {
    const units = row.checks?.filter(c => c.method === "unit") ?? [];
    const checks = row.evidence.kind === "unit" ? [{ id: row.id, test: row.evidence.test }, ...units] : units;
    for (const { id, test } of checks) {
      if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(id)) continue;
      const file = join(system, ".pottery/cache/unit-results", id + ".json");
      try {
        if (!existsSync(file)) continue;
        const record = JSON.parse(readFileSync(file, "utf8"));
        if (record.id === id && record.test === test && dated(record.at) && ["passed", "failed", "missing"].includes(record.result))
          runs[id] = { at: new Date(record.at).toISOString(), result: record.result };
      } catch { /* A missing or corrupt receipt cannot be evidence. */ }
    }
  }
  return runs;
}
