import { setLocale, type BuildPlan, type TemplatePick } from "@ptry/core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { formatFind } from "./lookup.js";
import { formatBuild } from "./plan.js";

const pick = (name: string, extra: Partial<TemplatePick> = {}): TemplatePick => ({
  kind: "template",
  name,
  score: 20,
  fit: 20,
  question: "Which records are there, and what can I do with them?",
  install: `pottery add ${name}`,
  installed: false,
  mismatches: [],
  required: ["ListToolbar"],
  optional: ["BulkActions"],
  examples: ["RowPreview"],
  ...extra,
});
const pageShell = pick("page-shell", { kind: "page-shell", score: 0, fit: 0, question: undefined, required: [], optional: [], examples: [], installed: true });

beforeEach(() => setLocale("en"));
afterEach(() => setLocale("en"));

describe("formatBuild", () => {
  const plan: BuildPlan = {
    idea: "invoices with a due date picker",
    recommendation: pick("list-page"),
    alternatives: [pick("dashboard-overview", { score: 4, fit: 12, question: "How are we doing?", mismatches: [{ notFor: "one record's detail", words: ["detail"] }] }), pageShell],
    uncovered: ["due", "date", "picker"],
    missing: [{ kind: "component", id: "date-picker", write: 'import { DatePicker } from "@/components/ui/date-picker"', description: "A date input", score: 20, installed: false }],
  };

  it("leads with the pick, its sections by role, then the alternatives and the missing parts", () => {
    const text = formatBuild(plan);
    expect(text.split("\n").slice(0, 6)).toEqual([
      "Start from: list-page  (score 20)",
      "  Which records are there, and what can I do with them?",
      "  pottery add list-page",
      "  Required sections: ListToolbar",
      "  Optional sections: BulkActions",
      "  Example sections, to replace or delete: RowPreview",
    ]);
    expect(text).toContain("Also consider:\n  2. dashboard-overview  (score 4)");
    expect(text).toContain('     Does not fit: "one record\'s detail" (detail)');
    expect(text).toContain("  3. PageShell alone\n     The frame only");
    expect(text).toContain("     pottery add page-shell  (installed)");
    expect(text).toContain("Parts the pick does not have, for: due, date, picker\n  date-picker  import { DatePicker }");
    expect(text).toContain("not installed: pottery add date-picker");
  });

  it("says why PageShell comes first, in Korean too", () => {
    const fallback: BuildPlan = { ...plan, recommendation: pageShell, alternatives: [pick("list-page", { score: 4 })], fallback: "low-score", missing: [] };
    expect(formatBuild(fallback).split("\n")[0]).toBe("Start from: PageShell alone  (no template fits well enough: list-page scored 4, below 8)");
    expect(formatBuild(fallback)).toContain("No component matches: due, date, picker.");
    expect(formatBuild({ ...fallback, alternatives: [], fallback: "no-templates", uncovered: [] })).toBe(
      [
        "Start from: PageShell alone  (the design system has no page templates yet)",
        "  The frame only (header, filters row, width, section spacing): compose the sections from the brief.",
        "  pottery add page-shell  (installed)",
        "",
        "The pick covers every word of the idea.",
      ].join("\n"),
    );
    setLocale("ko");
    expect(formatBuild(fallback).split("\n")[0]).toBe("여기서 시작: PageShell만  (충분히 맞는 템플릿이 없다: list-page가 4점으로 기준 8점에 못 미친다)");
  });
});

describe("formatFind with templates", () => {
  it("shows the question and leaves out the add hint the write line already gives", () => {
    const text = formatFind({
      query: "list",
      ambiguous: false,
      alternatives: [],
      hits: [{ kind: "template", id: "list-page", write: "pottery add list-page", description: "A list of records", question: "Which records are there?", score: 18, installed: false, maturity: "experimental" }],
    });
    expect(text).toBe(["1.  template  list-page  pottery add list-page", "              A list of records · Which records are there? · experimental · score 18"].join("\n"));
  });
});
