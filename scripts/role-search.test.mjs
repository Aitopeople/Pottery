import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { find, loadCatalog, loadContext } from "../packages/core/src/index.ts";
import { evaluateSearch } from "./role-search.mjs";

const catalog = { components: ["one", "two", "three"].map(name => ({ name, exports: [] })) };
const task = { id: "first", ko: "첫 요청", en: "first request", expected: ["one"] };
const result = (ids, alternatives = []) => ({
  hits: ids.map(id => ({ id })), ambiguous: alternatives.length > 1, alternatives,
});

it("counts a third-place hit, a missing answer and false certainty separately for each language", () => {
  const report = evaluateSearch([task], catalog, (_, query, options) => {
    expect(options).toMatchObject({ kind: "component", limit: 3 });
    return query === task.ko ? result(["two", "three", "one"]) : result([]);
  });
  expect(report.summary.ko).toMatchObject({ single: 1, top1: 0, top3: 1, confidentWrong: 1, missing: 0 });
  expect(report.summary.en).toMatchObject({ single: 1, top1: 0, top3: 0, confidentWrong: 0, missing: 1 });
});

it("requires two relevant alternatives and rejects irrelevant hits even when tied", () => {
  const unclear = { ...task, expected: ["one", "two"] };
  const outside = { id: "other", ko: "우주", en: "cosmos", expected: [] };
  const { summary } = evaluateSearch([unclear, outside], catalog, (_, query) => {
    if (query === unclear.ko) return result(["one", "two"], ["one", "two"]);
    if (query === outside.ko) return result([]);
    return result(["one", "three"], ["one", "three"]);
  });
  expect(summary.ko).toMatchObject({ resolvedAmbiguity: 1, rejected: 1 });
  expect(summary.en).toMatchObject({ resolvedAmbiguity: 0, rejected: 0, confidentWrong: 0 });
  const decisive = evaluateSearch([unclear, outside], catalog, () => result(["one"]));
  expect(decisive.summary.en.confidentWrong).toBe(2);
});

it("rejects empty, duplicated, literal and unknown cases before reporting a score", () => {
  for (const invalid of [[], [task, task], [task, { ...task, id: "next" }], [{ ...task, ko: "" }], [{ ...task, en: "One" }],
    [{ ...task, expected: ["one", "one"] }], [{ ...task, expected: ["unknown"] }]]) {
    expect(() => evaluateSearch(invalid, catalog, () => result([]))).toThrow();
  }
  const aliased = { components: [{ name: "one", exports: ["Primary"], roles: [{ en: ["first-request"], ko: ["처음"] }] }] };
  expect(() => evaluateSearch([task], aliased, () => result([]))).toThrow(/literal query/);
});

it("runs the fixed bilingual sample against the product catalog", async () => {
  const context = await loadContext(resolve(import.meta.dirname, "../design-system"));
  const cases = JSON.parse(readFileSync(new URL("./role-search-cases.json", import.meta.url), "utf8"));
  const { rows, summary } = evaluateSearch(cases, loadCatalog(context), find);
  for (const row of rows.filter(row => row.expected.length > 1)) {
    const label = `${row.locale}/${row.id}`;
    expect(row.expected, label).toContain(row.top[0]);
    expect(row.expected, label).toEqual(expect.arrayContaining(row.alternatives));
  }
  for (const locale of ["ko", "en"]) {
    expect(rows.filter(row => row.locale === locale && !row.passed)).toEqual([]);
    expect(summary[locale]).toEqual({
      single: 12, top1: 12, top3: 12, missing: 0, confidentWrong: 0,
      ambiguous: 3, resolvedAmbiguity: 3, outside: 2, rejected: 2,
    });
  }
});
