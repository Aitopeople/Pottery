import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import { missingResults, unitPlan, recordUnits } from "./verification-cases.mjs";

it("selects exact source checks without previews, deduplicating owner and child requests", () => {
  const [ime] = unitPlan(["utils.verify-ime"]);
  expect(ime.path).toMatch(/utils\.test\.tsx$/);
  expect(unitPlan(["utils.verify-ime", "utils.verify-ime.auto"])).toEqual([ime]);
  expect(unitPlan(["utils"])).toContainEqual(ime);
  expect(unitPlan(["card.slot-precedence"])[0].ids.has("card.slot-precedence")).toBe(true);
});

it("rejects empty, invalid, unrelated and browser-only selectors", () => {
  for (const ids of [[], ["../utils"], ["card.rows"], ["utils.verify-ime.review"], ["utils", "unknown"]]) {
    expect(() => unitPlan(ids)).toThrow();
  }
});

it("requires the exact test and file to pass, including every parameterized instance", () => {
  const plan = unitPlan(["utils.verify-ime"]);
  const [{ path, test }] = plan;
  const run = (name, ...statuses) => missingResults(plan, { testResults: [{ name, assertionResults:
    statuses.map(status => ({ title: test, status })) }] });
  expect(run(path, "passed", "passed")).toEqual([]);
  expect(run(path, "passed", "pending")).toEqual(plan);
  expect(run(path)).toEqual(plan);
  expect(run(path + ".other", "passed")).toEqual(plan);
});

it("records the last source test outcome without retaining Vitest logs", () => {
  const root = mkdtempSync(join(tmpdir(), "pt-units-"));
  try {
    const plan = unitPlan(["utils.verify-ime"]);
    const [{ path, test }] = plan;
    for (const status of ["passed", "failed", "missing"]) {
      recordUnits(plan, {testResults: [{name: path, assertionResults: [{title: test, status}]}]}, root);
      const receipt = JSON.parse(readFileSync(join(root, ".pottery/cache/unit-results/utils.verify-ime.auto.json"), "utf8"));
      expect(receipt).toMatchObject({test, result: status});
      expect(receipt).not.toHaveProperty("path");
    }
  } finally { rmSync(root, {recursive: true, force: true}); }
});
