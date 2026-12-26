import { expect, it } from "vitest";
import { DEFAULT_MATRIX, planConditions } from "../../packages/dashboard/dist/server/verify.js";
import { evidence, inventory } from "./inventory.mjs";

const plan = planConditions(DEFAULT_MATRIX, "full", true).conditions;
const story = "card.stories.tsx::Stress";
const runs = plan.filter(c => !c.only).map(({ label }) => ({
  target: story, condition: label, screenshot: label + ".png", findings: [],
}));
const exists = () => true;

it("keeps resumed or quick development reports out of release evidence", () => {
  const root = process.cwd();
  const report = { root, set: "full", stress: true, runs };
  for (const change of [{quick: true}, {reuse: {reused: 1}}, {runs: [{...runs[0], reused: true}]}]) {
    expect(() => inventory({}, root, {...report, ...change})).toThrow(/full stress report/);
  }
});

it("never counts an absent, duplicated or partially captured state as observed", () => {
  expect(evidence([], [], exists).status).toBe("incomplete");
  expect(evidence([story], runs.slice(1), exists).status).toBe("incomplete");
  expect(evidence([story], runs, path => path !== "baseline.png").missing).toEqual([
    { target: story, condition: "baseline", reason: "screenshot" },
  ]);
  expect(() => evidence([story], [...runs, runs[0]], exists)).toThrow(/repeated/);
  expect(() => evidence(["wrong"], runs, exists)).toThrow(/Unexpected/);
});

it("does not infer keyboard coverage from touch and rendering, even with all layout axes", () => {
  expect(evidence([story], runs, exists)).toMatchObject({ status: "observed", keyboard: [] });
  const keys = plan.filter(c => c.only === "keyboard-flow").map(c => ({ ...runs[0], condition: c.label }));
  const partial = evidence([story], [...runs, keys[0]], exists);
  expect(partial.status).toBe("incomplete");
  expect(partial.missing.map(m => m.condition)).toContain("input:keyboard engine:firefox");
  expect(partial.missing.map(m => m.condition)).toContain("input:keyboard lang:ko engine:firefox");
  expect(evidence([story], runs.concat(keys.slice(0, 3)), exists).status).toBe("incomplete");
  expect(evidence([story], runs.concat(keys), exists).keyboard).toHaveLength(6);
});

it("retains warnings and errors even if an image could not be saved", () => {
  const add = severity => ({ ...runs[0], findings: [{ severity, kind: "layout", rule: "overlap" }] });
  expect(evidence([story], [add("warn"), ...runs.slice(1)], exists).status).toBe("review");
  const failure = evidence([story], [add("error")], () => false);
  expect(failure.status).toBe("error");
  expect(failure.findings[0]).toMatchObject({ rule: "overlap", screenshot: "baseline.png" });
  expect(failure.missing.length).toBeGreaterThan(1);
});
