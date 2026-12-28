import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import type { Condition, VerifyRun, VerifyFinding } from "./verify.js";
import { sha256 } from "@ptry/core";
import type { CaseLink } from "./case-links.js";
import { recordChecks } from "./check-history.js";

const groups = ["zoom", "reflow", "stress", "standard"] as const;
const folder = ".pottery/cache/verification";

type Sample = { at: string; issues: string[]; passed: string[] };
function priorSamples(dir: string): Map<string, Sample> {
  try {
    const data = JSON.parse(readFileSync(join(dir, "comparison.json"), "utf8"));
    return new Map(Object.entries<Sample>(data).filter(([, s]) => s && typeof s.at === "string" &&
      Array.isArray(s.issues) && Array.isArray(s.passed)));
  } catch { return new Map(); }
}

/** Keep the last completed selection per check. A quick run must not erase a stress review.
 * Save evidence data only. Never open a path supplied by a report or a request. */
export function verificationView(runs: VerifyRun[], conditions: Condition[], at: string,
  samples = new Map<string, Sample>(), links: CaseLink[] = [], caseId?: string) {
  const byLabel = new Map(conditions.map(c => [c.label, c]));
  const assertions = new Map(links.flatMap(l => (l.checks ?? []).map(c => [c.id, sha256(JSON.stringify([c.id, c.expected, c.validator]))] as const)));
  return Object.fromEntries(groups.flatMap(group => {
    const rows = runs.filter(r => group === "stress" ? r.observations !== undefined
      : group === "standard" ? r.observations === undefined && !["browserZoom:2", "viewport:320"].includes(r.condition)
      : r.condition === (group === "zoom" ? "browserZoom:2" : "viewport:320"));
    if (!rows.length) return [];
    const issues = rows.flatMap(run => {
      const c = byLabel.get(run.condition)!;
      const details = { target: run.target, condition: run.condition, engine: c.engine, lang: c.lang,
        width: c.viewport, height: c.height, scale: c.textScale, scheme: c.colorScheme };
      const key = sha256(JSON.stringify([run.target, group, c]));
      const previous = samples.get(key);
      const incomplete = run.findings.some(f => f.kind === "render" || f.kind === "exception" ||
        (f.kind === "flow" && f.severity === "error" && !f.rule));
      const measured: Sample = { at, issues: [], passed: [] };
      for (const r of run.caseResults ?? []) {
        const assertion = assertions.get(r.checkId);
        if (assertion && r.status === "passed") measured.passed.push(assertion);
      }
      const describe = (f: VerifyFinding, observation: boolean) => {
        const assertion = f.rule && assertions.get(f.rule);
        const id = sha256(JSON.stringify([f.kind, f.rule, f.severity, observation, f.nodes, assertion || f.message]));
        measured.issues.push(id);
        const change = !previous || incomplete || run.reused ? "unknown" :
          previous.issues.includes(id) ? "existing" :
          assertion && previous.passed.includes(assertion) ? "regression" :
          assertion ? "unknown" : "new";
        return { ...details, ...f, observation, change, comparedAt: previous?.at };
      };
      const found = [...run.findings.map(f => describe(f, false)), ...(run.observations ?? []).map(f => describe(f, true))];
      if (!run.reused) {
        samples.delete(key);
        if (!incomplete) samples.set(key, measured);
      }
      return found;
    });
    return [[group, { at, ...(caseId && { caseId }), targets: new Set(rows.map(r => r.target)).size, runs: rows.length,
      reused: rows.filter(r => r.reused).length, issues }]] as const;
  }));
}

export function saveVerification(root: string, runs: VerifyRun[], conditions: Condition[], links: CaseLink[] = [], caseId?: string) {
  const dir = join(root, folder);
  const at = new Date().toISOString();
  const samples = priorSamples(dir);
  const views: Record<string, unknown> = verificationView(runs, conditions, at, samples, links, caseId);
  views.comparison = Object.fromEntries([...samples].slice(-20000));
  const records = keyboardRecords(runs, conditions, links, at);
  if (Object.keys(records).length) views.keyboard = { ...readKeyboardRecords(root), ...records };
  views.checks = recordChecks(root, runs, conditions, links);
  for (const [group, view] of Object.entries(views)) {
    mkdirSync(dir, { recursive: true });
    const temp = join(dir, randomUUID() + ".tmp");
    try {
      writeFileSync(temp, JSON.stringify(view), { flag: "wx" });
      renameSync(temp, join(dir, group + ".json"));
    } finally {
      rmSync(temp, { force: true });
    }
  }
}

export function readVerification(root: string) {
  return Object.fromEntries(groups.map(group => {
    const path = join(root, folder, group + ".json");
    if (!existsSync(path)) return [group, null];
    const view = JSON.parse(readFileSync(path, "utf8"));
    if (!Array.isArray(view?.issues) || !Number.isInteger(view.runs)) throw new Error("Invalid verification snapshot");
    return [group, view];
  }));
}

export interface KeyboardRecord {
  source?: string;
  at: string;
  expected: string;
  targets: string[];
  runs: { target: string; condition: string; errors: number; reused: boolean }[];
}

/** Only keyboard conditions execute keyboardFlow. A render cannot establish a manual or unit assertion. */
export function keyboardRecords(runs: VerifyRun[], conditions: Condition[], links: CaseLink[], at: string) {
  const labels = new Set(conditions.filter(c => c.input === "keyboard").map(c => c.label));
  const selected = runs.filter(r => labels.has(r.condition));
  const records: Record<string, KeyboardRecord> = {};
  for (const link of links) {
    if (link.kind !== "keyboard") continue;
    const rows = selected.filter(r => link.targets.includes(r.target));
    if (!rows.length) continue;
    records[link.id] = { at, source: link.source, expected: link.expected, targets: link.targets, runs: rows.map(r => ({
      target: r.target, condition: r.condition, reused: !!r.reused,
      errors: r.findings.filter(f => f.severity === "error").length,
    })) };
  }
  return records;
}

export function readKeyboardRecords(root: string): Record<string, KeyboardRecord> {
  const file = join(root, folder, "keyboard.json");
  if (!existsSync(file)) return {};
  try {
    const data = JSON.parse(readFileSync(file, "utf8"));
    return Object.fromEntries(Object.entries(data).filter(([, r]) => {
      const record = r as KeyboardRecord;
      return typeof record?.at === "string" && Array.isArray(record.runs) &&
        record.runs.every(row => typeof row?.target === "string" && typeof row.condition === "string" && Number.isInteger(row.errors));
    })) as Record<string, KeyboardRecord>;
  } catch {
    return {};
  }
}
