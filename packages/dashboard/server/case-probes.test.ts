import { describe, expect, it, vi } from "vitest";
import { runCaseProbes } from "./case-probes.js";
import { expectedLabels } from "./case-schedule.js";
import type { Condition, PwPage } from "./verify.js";

const fixture = (value: unknown, caseId = "card.rows", label = "baseline") => {
  const page = { evaluate: vi.fn().mockResolvedValue(value) } as unknown as PwPage;
  return {
    page, target: "ui/card.stories.tsx::Comparison", condition: { label } as Condition, findings: [],
    checks: [{ id: caseId + ".auto", caseId, validator: "case-probe" as const, method: "browser" as const, expected: "same row", targets: [] }],
    reset: vi.fn(async () => {}),
  };
};

describe("registry browser checks", () => {
  it("does not repeat probes under unrelated conditions", async () => {
    const input = fixture(null, "card.rows", "lang:ko");
    expect(await runCaseProbes(input)).toEqual([]);
    expect(input.page.evaluate).not.toHaveBeenCalled();
    expect(expectedLabels("card.rows")).toEqual(["baseline", "viewport:360 input:touch"]);
    expect(expectedLabels("dialog.layout")).toEqual(["browserZoom:2"]);
    expect(expectedLabels("marquee.reduced")).toEqual(["motion:reduce"]);
    expect(expectedLabels("custom.adaptive", { conditions: ["lang:ko"] })).toEqual(["lang:ko"]);
  });
  it("never awards a pass for missing fixtures, unknown probes, or failing automation", async () => {
    const input = fixture([]);
    input.checks.push(fixture(null, "custom.review").checks[0]);
    expect((await runCaseProbes(input)).map(r => r.status)).toEqual(["unavailable", "unavailable"]);
    expect(input.reset).toHaveBeenCalledTimes(1);
    const broken = fixture(null);
    vi.mocked(broken.page.evaluate).mockRejectedValue(new Error("Preview unavailable"));
    expect(await runCaseProbes(broken)).toMatchObject([{ status: "unavailable", actual: "Preview unavailable" }]);
  });
  it("keeps non-browser review requests outside browser execution", async () => {
    const input = fixture(null);
    expect(await runCaseProbes({ ...input, checks: [{ ...input.checks[0], validator: "contextual-review", method: "human" }] })).toEqual([]);
  });
  it("allows different card heights in a single column and fails misaligned rows in two columns", async () => {
    const a = { top: 10, bottom: 80, value: 21, action: 35, end: 60 };
    const b = { top: 90, bottom: 240, value: 143, action: 160, end: 210 };
    for (const [other, status] of [[b, "passed"], [a, "passed"], [{ ...a, action: 47 }, "failed"]] as const) {
      const [r] = await runCaseProbes(fixture([a, other]));
      expect(r).toMatchObject({ caseId: "card.rows", checkId: "card.rows.auto", status });
      expect(JSON.parse(r.actual)).toEqual([a, other]);
    }
  });
  it("distinguishes retained reduced content from a moving rail", async () => {
    for (const stationary of [true, false]) {
      const [r] = await runCaseProbes(fixture({ stationary, readable: true, count: 2, reduced: true }, "marquee.reduced", "motion:reduce"));
      expect(r.status).toBe(stationary ? "passed" : "failed");
    }
  });
  it("requires real pending feedback before accepting correctly sorted final rows", async () => {
    const before = { rows: [{ id: "a", value: 1 }, { id: "b", value: 3 }] };
    const after = { rows: [...before.rows].reverse(), sort: "descending" };
    for (const busy of [true, false]) {
      const input = fixture(before, "data-table.pending");
      input.page.locator = () => ({ click: vi.fn() }) as unknown as ReturnType<PwPage["locator"]>;
      input.page.waitForFunction = vi.fn();
      vi.mocked(input.page.evaluate).mockResolvedValueOnce(before)
        .mockResolvedValueOnce({ busy, rows: [], sort: "descending" }).mockResolvedValueOnce(after);
      expect(await runCaseProbes(input)).toMatchObject([{ status: busy ? "passed" : "failed" }]);
    }
  });
});
