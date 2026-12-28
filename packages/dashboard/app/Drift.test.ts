// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { CheckReport } from "./api.ts";
import { DriftScreen, filterDrift, styleClusters, styleGroup, usageCounts } from "./screens/Drift.tsx";

it("counts a finding that another one already sums up only once", () => {
  const report = {
    findings: [
      { file: "src/a.tsx", severity: "warn", rule: "experimental-usage", message: "tour and stat are experimental" },
      { file: "src/b.tsx", severity: "warn", rule: "experimental-usage", grouped: true },
    ],
    review: [],
  } as unknown as CheckReport;
  expect(filterDrift(report, "", "", "")).toMatchObject({ active: [report.findings[0]], count: 1, total: 1 });
});

it("shows the rule levels the project changed, with their reasons", async () => {
  const report: CheckReport = {
    root: "/p", generatedAt: "", findings: [], review: [], unusedTokens: [],
    ruleOverrides: [{ rule: "raw-html", from: "error", to: "warn", reason: "Legacy pages move in March" }],
    summary: { files: 1, errors: 0, warnings: 0, baseline: 0, exceptions: 0, review: 0 },
  } as unknown as CheckReport;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify(report), { headers: { "content-type": "application/json" } }));
  const box = document.createElement("div");
  const root = createRoot(box);
  await act(async () => root.render(createElement(DriftScreen, { root: "/p", onChanged: () => undefined })));
  expect(box.textContent).toContain("Raw HTML");
  expect(box.textContent).toContain("Legacy pages move in March");
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

it("says which files were checked as marketing pages", async () => {
  const report = {
    root: "/p", generatedAt: "", findings: [], review: [], unusedTokens: [], marketing: ["src/pages/launch/page.tsx"],
    summary: { files: 1, errors: 0, warnings: 0, baseline: 0, exceptions: 0, review: 0 },
  } as unknown as CheckReport;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify(report), { headers: { "content-type": "application/json" } }));
  const box = document.createElement("div");
  const root = createRoot(box);
  await act(async () => root.render(createElement(DriftScreen, { root: "/p", onChanged: () => undefined })));
  expect(box.querySelector("details summary")?.textContent).toContain("1 file with a marketing path label");
  expect(box.querySelector("details li")?.textContent).toBe("src/pages/launch/page.tsx");
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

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

it("filters visual suggestions independently from actionable warnings", () => {
  const report = { findings: [{ file: "a", severity: "warn", rule: "hardcoded", designReview: true },
    { file: "b", severity: "warn", rule: "grid-span" }], review: [] } as unknown as CheckReport;
  expect(filterDrift(report, "design", "", "").active).toEqual([report.findings[0]]);
  expect(filterDrift(report, "warn", "", "").active).toEqual([report.findings[1]]);
});

it("groups utility and inline values by property while keeping axes distinct", () => {
  const key = styleGroup({ text: "py-[19px]", property: "padding-block" });
  expect(styleGroup({ text: 'paddingBlock: "19px"', property: "padding-block" })).toBe(key);
  expect(styleGroup({ text: "px-[19px]", property: "padding-inline" })).not.toBe(key);
});

it("counts each visual decision once and separates local from repeated values", () => {
  const f = { designReview: true, file: "a.tsx", line: 2, column: 5, rule: "arbitrary-value",
    text: "p-[18px]", property: "padding", severity: "warn" };
  const report = { findings: [{ ...f, rule: "layout-only-classname" }, f, { ...f, file: "b.tsx" },
    { ...f, column: 20, text: "p-[24px]" }, { ...f, severity: "error", designReview: false }], review: [] } as unknown as CheckReport;
  const view = filterDrift(report, "", "", "");
  expect(view.designCount).toBe(3);
  expect(view.count).toBe(4);
  expect(view.secondary.get(report.findings[1])?.rule).toBe("layout-only-classname");
  expect(filterDrift(report, "design", "layout-only-classname", "").count).toBe(1);
  expect(filterDrift(report, "repeated", "", "").count).toBe(2);
  expect(filterDrift(report, "repeated", "", "b.tsx").count).toBe(1);
  expect(filterDrift(report, "error", "", "").count).toBe(1);
  expect(report.findings).toHaveLength(5);
});

it("prioritizes actionable and recurring work without dropping optional design details", () => {
  const item = { designReview: true, rule: "arbitrary-value", text: "p-[17px]", property: "padding", file: "x", column: 1 };
  const report = { findings: [
    { ...item, line: 1 }, { ...item, line: 2 }, { ...item, line: 3 },
    { ...item, line: 4, text: "p-[13px]" },
    { file: "y", severity: "warn", rule: "grid-span" },
  ], review: [{ file: "z" }] } as unknown as CheckReport;
  const view = filterDrift(report, "priority", "", "");
  expect(view.active.map(f => f.line)).toEqual([1, 2, 3, undefined]);
  expect(view.review).toEqual(report.review);
  expect(filterDrift(report, "local", "", "").count).toBe(3);
  expect(filterDrift(report, "repeated", "", "").count).toBe(0);
  expect(filterDrift(report, "priority", "arbitrary-value", "").count).toBe(4);
  expect(filterDrift(report, "", "", "").count).toBe(6);
  expect(filterDrift(report, "design", "", "").count).toBe(4);
});

it("groups local occurrences, de-duplicates source positions and only offers unambiguous exact swaps", () => {
  const item = { designReview: true, file: "a.tsx", line: 2, column: 1, rule: "arbitrary-value",
    text: "p-[16px]", property: "padding", severity: "warn",
    candidates: [{ token: "spacing.md", from: "16px", to: "16px", replacement: "p-md" }] };
  const rows = [item, { ...item, line: 3 }, { ...item, line: 4 }] as unknown as CheckReport["findings"];
  expect(styleClusters([...rows.slice(0, 2), rows[0]])).toEqual([]);
  expect(styleClusters(rows)[0].token).toMatchObject({ token: "spacing.md" });
  expect(styleClusters([...rows, { ...rows[0], column: 22 }])[0].token).toBeTruthy();
  const conflict = styleClusters([...rows, { ...rows[0], column: 3 }])[0];
  expect(conflict.token).toBeFalsy();
  expect(conflict.reason).toBe("sameLine");
  expect(styleClusters(rows.map(r => ({ ...r, candidates: undefined })))[0].token).toBeFalsy();
});

it("tracks propagation separately from the queue for bulk changes", () => {
  const report = {
    findings: ["a", "b", "c"].map((file, i) => ({
      file, line: 1, column: 2, rule: "arbitrary-value", text: "gap-[16px]", property: "gap",
      designReview: true, severity: "warn", styleRevision: file, styleKept: i < 2,
    })), review: [],
  } as unknown as CheckReport;
  const uses = () => filterDrift(report, "uses", "", "").active;
  expect(usageCounts(uses())).toEqual({ total: 3, kept: 2, fresh: 1, revisit: 0 });
  expect(styleClusters(uses())).toEqual([]);
  expect(filterDrift(report, "kept", "", "")).toMatchObject({ count: 2, total: 3 });
  for (const tab of ["uses", "repeated", "priority"]) expect(filterDrift(report, tab, "", "").repeated.size).toBe(0);
  expect(filterDrift(report, "uses", "", "c").active).toEqual([report.findings[2]]);
  report.findings[2].styleRevisit = true;
  expect(usageCounts(uses())).toMatchObject({ fresh: 0, revisit: 1 });
  expect(filterDrift(report, "priority", "", "").active).toEqual([report.findings[2]]);
  expect(filterDrift(report, "revisit", "", "").active).toEqual([report.findings[2]]);
});
