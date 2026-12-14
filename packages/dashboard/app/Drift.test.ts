// @vitest-environment jsdom
import { expect, it } from "vitest";
import type { CheckReport } from "./api.ts";
import { filterDrift } from "./screens/Drift.tsx";

it("filters active findings without changing verdicts, counting baselines or mixing review with errors", () => {
  const report = {
    findings: [
      { file: "src/table.tsx", severity: "error", rule: "arbitrary-value" },
      { file: "src/a.tsx", severity: "warn", rule: "experimental-usage" },
      { file: "src/table.tsx", severity: "warn", rule: "experimental-usage", baseline: true },
      { file: "src/table.tsx", severity: "error", rule: "hardcoded", exception: { valid: true } },
    ],
    review: [{ file: "src/a.tsx" }],
  } as CheckReport;
  const before = JSON.stringify(report);
  expect(filterDrift(report, "", "", "")).toMatchObject({ count: 4, total: 4 });
  expect(filterDrift(report, "error", "", "SRC\\TABLE").active).toEqual([report.findings[0]]);
  expect(filterDrift(report, "warn", "", "table").count).toBe(0);
  expect(filterDrift(report, "", "experimental-usage", "").count).toBe(1);
  expect(filterDrift(report, "review", "", "a.tsx").review).toEqual(report.review);
  expect(filterDrift(report, "exceptions", "hardcoded", "").exceptions).toEqual([report.findings[3]]);
  expect(JSON.stringify(report)).toBe(before);
});
