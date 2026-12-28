import { spawnSync } from "node:child_process";
import { mkdirSync, renameSync, writeFileSync, existsSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { unitSourceExists } from "@ptry/core";

const repo = resolve(import.meta.dirname, "../..");
const system = join(repo, "design-system");

/** Resolve only local tests. No commands, patterns or filesystem paths from the registry. */
export function unitPlan(selectors, root = system) {
  if (!selectors.length) throw Error("Specify an item, verification case or check ID, e.g. pnpm test:cases utils.verify-ime");
  const plan = new Map();
  for (const selector of new Set(selectors)) {
    if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/.test(selector)) throw Error("Invalid selector " + selector);
    const [name] = selector.split(".");
    const dir = ["components", "recipes", "effects"].map(group => join(root, group, name))
      .find(path => existsSync(join(path, "registry-item.json")));
    if (!dir) throw Error("Unknown item " + name);
    const item = JSON.parse(readFileSync(join(dir, "registry-item.json"), "utf8"));
    let found = false;
    for (const row of item.meta.contract?.verificationCases ?? []) {
      const units = row.evidence.kind === "unit" ? [{ ...row.evidence, id: row.id }] : [];
      for (const check of row.checks ?? []) {
        if (check.method === "unit" && check.validator === "named-test") units.push(check);
      }
      for (const { file, test, id } of units) {
        if (![name, row.id, id].includes(selector)) continue;
        if (typeof file !== "string" || typeof test !== "string" || !unitSourceExists(dir, file, test)) {
          throw Error("Missing unit source for " + id);
        }
        const path = join(dir, file);
        const key = JSON.stringify([path, test]);
        if (!plan.has(key)) plan.set(key, { path, test, ids: new Set() });
        plan.get(key).ids.add(id);
        found = true;
      }
    }
    if (!found) throw Error("No source unit check for " + selector + ". Check its browser or review requirements separately.");
  }
  return [...plan.values()];
}

export function missingResults(plan, report) {
  return plan.filter(({ path, test }) => {
    const matches = report.testResults.filter(file => resolve(file.name) === path)
      .flatMap(file => file.assertionResults.filter(row => row.title === test));
    return !matches.length || matches.some(row => row.status !== "passed");
  });
}

// Historical receipts describe this source checkout, never the consuming app.
// Keep separate receipts per id so disjoint runs cannot overwrite one another.
export function recordUnits(plan, report, root = system) {
  const dir = join(root, ".pottery/cache/unit-results");
  mkdirSync(dir, { recursive: true });
  const at = new Date().toISOString();
  for (const {path, test, ids} of plan) {
    const matches = report.testResults.filter(file => resolve(file.name) === path)
      .flatMap(file => file.assertionResults.filter(row => row.title === test));
    const result = matches.some(row => row.status === "failed") ? "failed" :
      matches.length && matches.every(row => row.status === "passed") ? "passed" : "missing";
    for (const id of ids) {
      if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(id)) throw Error("Invalid source check ID");
      const temp = join(dir, id + "." + process.pid + ".tmp");
      writeFileSync(temp, JSON.stringify({ id, test, result, at }), { flag: "wx" });
      renameSync(temp, join(dir, id + ".json"));
    }
  }
}

function main() {
  const plan = unitPlan(process.argv.slice(2));
  const files = [...new Set(plan.map(row => row.path))];
  const names = [...new Set(plan.map(row => row.test.replace(/[.*+?^$()|[\]\\]/g, "\\$&")))];
  const vitest = join(dirname(createRequire(join(repo, "package.json")).resolve("vitest/package.json")), "vitest.mjs");
  const scratch = mkdtempSync(join(tmpdir(), "pottery-cases-"));
  const output = join(scratch, "results.json");
  try {
    const run = spawnSync(process.execPath, [vitest, "run", "--project", "design-system", ...files,
      "--testNamePattern", "(?:^|\\s)(?:" + names.join("|") + ")$", "--reporter=default", "--reporter=json", "--outputFile.json", output],
      { cwd: repo, stdio: "inherit" });
    if (run.error) throw run.error;
    const report = existsSync(output) ? JSON.parse(readFileSync(output, "utf8")) : { testResults: [] };
    recordUnits(plan, report);
    if (run.status !== 0) {
      process.exitCode = run.status ?? 1;
      return;
    }
    const missing = missingResults(plan, report);
    if (missing.length) throw Error("No passing result for " + missing.flatMap(row => [...row.ids]).join(", "));
  } finally {
    if (existsSync(output)) unlinkSync(output);
    rmdirSync(scratch);
  }
  console.log(plan.length + " named unit checks passed in " + files.length + " files.");
  for (const row of plan) console.log([...row.ids].join(", ") + " — " + row.test);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
