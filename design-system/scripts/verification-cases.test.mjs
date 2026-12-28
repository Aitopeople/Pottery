import { expect, it } from "vitest";
import { missingResults, unitPlan } from "./verification-cases.mjs";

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
