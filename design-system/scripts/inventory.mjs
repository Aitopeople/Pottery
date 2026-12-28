// Local evidence for a clean pack install. A rendered viewport is not a completed keyboard flow.
// pnpm exec node design-system/scripts/inventory.mjs <previous/base-ui> <app> <new-output.json>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { lockHash, readRegistryIndex, readRegistryItem, withLocale } from "@ptry/core";
import { componentSpec } from "../../packages/cli/dist/itemInfo.js";
import { listStories } from "../../packages/dashboard/dist/server/preview.js";
import { DEFAULT_MATRIX, planConditions } from "../../packages/dashboard/dist/server/verify.js";
import { contracts } from "./contracts.mjs";

const matrix = planConditions(DEFAULT_MATRIX, "full", true).conditions;
const required = matrix.filter(c => !c.only).map(c => c.label);
const keys = matrix.filter(c => c.only === "keyboard-flow").map(c => c.label);
const read = p => readFileSync(p, "utf8");
const json = p => JSON.parse(read(p));

export function evidence(targets, runs, exists) {
  const missing = [];
  const keyboard = [];
  const findings = [];
  const observations = [];
  const seen = new Set();
  for (const run of runs) {
    const { target, condition, screenshot } = run;
    const key = [target, condition].join("\n");
    if (!targets.includes(target) || seen.has(key)) throw Error("Unexpected or repeated run " + key);
    seen.add(key);
    if (!screenshot || !exists(screenshot)) missing.push({ target, condition, reason: "screenshot" });
    if (keys.includes(condition)) keyboard.push({ target, condition });
    for (const { kind, rule } of run.observations ?? []) observations.push({ target, condition, screenshot, kind, rule });
    for (const { severity, kind, rule } of run.findings) findings.push({ target, condition, screenshot, severity, kind, rule });
  }
  for (const target of targets) {
    const labels = keyboard.some(k => k.target === target) ? required.concat(keys) : required;
    for (const condition of labels) {
      if (!seen.has([target, condition].join("\n"))) missing.push({ target, condition, reason: "condition" });
    }
  }
  if (!targets.length) missing.push({ reason: "story" });
  const status = findings.some(f => f.severity === "error") ? "error"
    : missing.length ? "incomplete" : findings.length ? "review" : "observed";
  return { status, targets, renders: runs.length, keyboard, missing, findings, ...(observations.length && { observations }) };
}

export function inventory(previous, app, report) {
  const root = resolve(app);
  if (resolve(report.root) !== root || report.set !== "full" || !report.stress || report.quick || report.reuse || report.runs.some(r => r.reused)) {
    throw Error("Expected the full stress report for this installation");
  }
  const system = join(root, "node_modules/@ptry/design-system");
  const registry = join(system, "registry");
  const { version, items } = readRegistryIndex(registry);
  const lock = json(join(root, "pottery.lock"));
  if (version !== lock.registry.version) throw Error("Stale lock");
  const all = [...items].map(e => readRegistryItem(registry, version, "base-ui", e.name));
  const deps = item => {
    const { implementation, shared } = item.meta.pottery.dependencyRoles.registry;
    return [...implementation, ...shared];
  };
  const previousIds = new Set(previous.ui.keys());
  const seen = new Set();
  const stories = listStories(root);
  const runs = Map.groupBy(report.runs, r => r.file);
  const rows = [];
  for (const item of all.filter(e => e.files.some(f => f.type === "registry:ui"))) {
    const name = item.name;
    if (seen.has(name)) throw Error("Duplicate item " + name);
    seen.add(name);
    const installed = lock.components[name];
    const file = "src/components/ui/" + name + ".stories.tsx";
    const targets = stories.filter(s => s.file === file).map(s => s.id);
    const evidenceRow = evidence(targets, runs.get(file) ?? [], path => existsSync(join(root, path)));
    const files = Object.entries(installed?.files ?? {});
    const changed = files.filter(([path, hash]) => {
      const absolute = join(root, path);
      return !existsSync(absolute) || lockHash(read(absolute)) !== hash;
    }).map(([p]) => p);
    const spec = withLocale("ko", () => componentSpec(system, name));
    if (!spec?.role || !spec.accessibility || !spec.states) throw Error("Missing contract for " + name);
    const current = installed?.version === version && !!installed.files[file] && !changed.length;
    rows.push({
      name, added: !previousIds.delete(name), maturity: item.meta.pottery.maturity, role: spec.role,
      states: spec.states, accessibility: spec.accessibility, dependencies: deps(item),
      consumers: all.filter(other => deps(other).includes(name)).map(other => other.name),
      current, changed, ...evidenceRow,
    });
  }
  const removed = [...previousIds];
  const { conditions, untested, review } = report.coverage;
  const gaps = conditions.filter(c => c.unavailable || c.missing);
  const summary = {
    from: previous.version, version, previous: previous.ui.size, current: rows.length, removed,
    added: rows.filter(row => row.added).map(row => row.name),
    changed: rows.filter(row => !row.current).map(row => row.name),
    status: Object.fromEntries([...Map.groupBy(rows, row => row.status)].map(([k, v]) => [k, v.length])),
    keyboard: rows.filter(row => row.keyboard.length).length, gaps, untested, review, fullRun: report.summary,
  };
  return { summary, required, notChecked: report.notChecked, rows };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [prior, app, dest] = process.argv.slice(2);
  if (!dest) throw Error("Expected previous registry, installed project and new output file");
  const report = json(join(app, ".pottery/cache/verify/report.json"));
  const result = inventory(contracts(prior), app, report);
  writeFileSync(dest, JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
  const s = result.summary;
  console.log(s);
  if (!s.current || s.removed.length || s.changed.length || s.gaps.length || s.untested.length || s.review.length ||
    s.status.error || s.status.incomplete || s.fullRun.errors) process.exitCode = 1;
}
