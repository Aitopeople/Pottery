import { setLocale, type BuildPlan, type TemplatePick } from "@ptry/core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { formatFind } from "./lookup.js";
import { buildOutput, formatBuild } from "./plan.js";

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
  context: [],
  sampleTerms: [],
  ...extra,
});
const pageShell = pick("page-shell", { kind: "page-shell", score: 0, fit: 0, question: undefined, required: [], optional: [], examples: [], installed: true });
const context = [
  { key: "entity", required: true, en: "What one row is", ko: "한 행이 무엇인지" },
  { key: "rowActions", required: false, en: "What can be done to one row", ko: "한 행에 할 수 있는 작업" },
];

beforeEach(() => setLocale("en"));
afterEach(() => setLocale("en"));

describe("formatBuild", () => {
  const plan: BuildPlan = {
    idea: "invoices with a due date picker",
    approach: { kind: "template", reason: "fits" },
    close: [],
    recommendation: pick("list-page"),
    alternatives: [pick("dashboard-overview", { score: 4, fit: 12, question: "How are we doing?", mismatches: [{ when: "one record's detail", words: ["detail"] }] }), pageShell],
    uncovered: ["due", "date", "picker"],
    missing: [{ kind: "component", id: "date-picker", write: 'import { DatePicker } from "@/components/ui/date-picker"', description: "A date input", score: 20, installed: false }],
  };

  it("shows independent component lookups before optional page references", () => {
    const inspect = "pottery info date-picker --json --brief --spec";
    const text = formatBuild({ ...plan, components: [{ name: "date-picker", description: "A date input", inspect }] });
    expect(text.split("\n").slice(0, 5)).toEqual([
      "Components to inspect", "  date-picker  A date input", "    " + inspect, "", "Optional page reference: list-page  (score 20)",
    ]);
  });

  it("lists the page reference, independent sections, then the alternatives and the missing parts", () => {
    const text = formatBuild(plan);
    expect(text.split("\n").slice(0, 4)).toEqual([
      "Optional page reference: list-page  (score 20)",
      "  Which records are there, and what can I do with them?",
      "  Sections to use independently: ListToolbar, BulkActions, RowPreview",
      "  pottery add list-page --part ListToolbar --dry-run",
    ]);
    expect(text).toContain("Also consider:\n  2. dashboard-overview  (score 4)");
    expect(text).toContain('     Does not fit: "one record\'s detail" (detail)');
    expect(buildOutput(plan).recommendation?.inspect).toBe("pottery info list-page --json --brief");
    expect(buildOutput(plan).recommendation?.sections[1]).toEqual({ name: "BulkActions", install: "pottery add list-page --part BulkActions" });
    expect(text).not.toContain("pottery add page-shell");
    expect(text).toContain("Parts the pick does not have, for: due, date, picker\n  date-picker  import { DatePicker }");
    expect(text).toContain("not installed: pottery add date-picker");
  });

  it("says to compose the page before naming PageShell, in Korean too", () => {
    const fallback: BuildPlan = { ...plan, approach: { kind: "compose", reason: "low-score" }, recommendation: pageShell, alternatives: [pick("list-page", { score: 4 })], fallback: "low-score", missing: [] };
    expect(formatBuild(fallback).split("\n")[0]).toBe("Compose this page from its content  (no template fits well enough: list-page scored 4, below 8)");
    expect(buildOutput(fallback)).toMatchObject({ recommendation: null, alternatives: [] });
    expect(formatBuild({ ...fallback, approach: { kind: "compose", reason: "no-templates" }, alternatives: [], fallback: "no-templates", uncovered: [] })).toBe(
      [
        "Compose this page from its content  (the design system has no page templates yet)",
        "  Lay it out from the brief with the design system's components, grid and flex. No template is needed.",
      ].join("\n"),
    );
    setLocale("ko");
    expect(formatBuild(fallback).split("\n")[0]).toBe("이 페이지는 내용에서 출발해 직접 구성한다  (충분히 맞는 템플릿이 없다: 가장 가까운 list-page도 4점이라 기준 8점에 못 미친다)");
  });

  it("says no template matched instead of giving a score nobody has", () => {
    const none: BuildPlan = { ...plan, approach: { kind: "compose", reason: "no-match" }, recommendation: pageShell, alternatives: [], fallback: "low-score", missing: [] };
    expect(formatBuild(none).split("\n")[0]).toBe("Compose this page from its content  (no template matches the idea's words)");
    // PageShell named by a template's notFor is an alternative, not a template that scored.
    const shellOnly: BuildPlan = { ...none, alternatives: [{ ...pageShell, insteadOf: { template: "list-page", when: "a few items" } }] };
    expect(formatBuild(shellOnly).split("\n")[0]).toBe("Compose this page from its content  (no template matches the idea's words)");
    const withShell: BuildPlan = { ...none, alternatives: [pageShell, pick("form-page", { score: 2.4 })] };
    expect(formatBuild(withShell).split("\n")[0]).toBe("Compose this page from its content  (no template fits well enough: form-page scored 2.4, below 8)");
    setLocale("ko");
    expect(formatBuild(none).split("\n")[0]).toBe("이 페이지는 내용에서 출발해 직접 구성한다  (아이디어의 낱말에 맞는 템플릿이 없다)");
    expect(formatBuild(none)).not.toContain("—");
  });
});

describe("formatBuild when the closest template is only an example", () => {
  const plan: BuildPlan = {
    idea: "landing page to recruit community members", approach: { kind: "compose", reason: "one-word" }, close: ["landing-event"],
    recommendation: pick("landing-demo", { required: [], optional: [], examples: [] }), alternatives: [], uncovered: ["recruit"], missing: [],
  };
  it("omits installation instructions and layouts from compose output", () => {
    expect(formatBuild(plan)).not.toMatch(/pottery add|Closest example|landing-event/);
    expect(buildOutput(plan)).toMatchObject({ recommendation: null, alternatives: [] });
    setLocale("ko");
    expect(formatBuild({ ...plan, approach: { kind: "compose", reason: "other-purpose" } })).toContain("landing-demo는 작업하는 화면이다");
  });
});

describe("formatBuild with context and what to start from instead", () => {
  const plan: BuildPlan = {
    idea: "compare two members",
    approach: { kind: "template", reason: "fits" },
    close: [],
    recommendation: pick("list-page", {
      context,
      sampleTerms: ["order", "주문"],
      mismatches: [
        { when: "one record's detail", instead: "detail-page", insteadAvailable: false, words: ["member"] },
        { when: "a few items without search", instead: "page-shell", insteadAvailable: true, words: ["few"] },
      ],
    }),
    alternatives: [{ ...pageShell, installed: false, insteadOf: { template: "list-page", when: "a few items without search" } }],
    uncovered: [],
    missing: [],
  };

  it("labels example data without making it mandatory", () => {
    expect(formatBuild(plan)).toContain("Example fields: entity, rowActions");
    expect(formatBuild(plan)).toContain("Example words to replace in content.ts: order, 주문");
    expect(JSON.stringify(buildOutput(plan))).not.toContain("required");
  });

  it("names what to start from instead, and says when that template is not here yet", () => {
    const text = formatBuild(plan);
    expect(text).toContain(`  Does not fit: "one record's detail" (member) → start from detail-page instead (not in this design system yet; compose the page yourself)`);
    expect(text).toContain('  Does not fit: "a few items without search" (few) → compose the page yourself instead');
  });

  it("speaks Korean", () => {
    setLocale("ko");
    const text = formatBuild(plan);
    expect(text).toContain("예시 데이터 항목: entity, rowActions");
    expect(text).toContain("  content.ts에서 바꿀 예시 단어: order, 주문");
    expect(text).toContain('→ 대신 detail-page에서 시작한다 (이 디자인 시스템에는 아직 없다. 직접 구성한다)');
  });
});

describe("formatFind with templates", () => {
  it("shows the question and leaves out the add hint the write line already gives", () => {
    const text = formatFind({
      query: "list",
      ambiguous: false,
      alternatives: [],
      hits: [{ kind: "template", id: "list-page", write: "pottery info list-page", description: "A list of records", question: "Which records are there?", score: 18, installed: false, maturity: "experimental" }],
    });
    expect(text).toBe(["1.  template  list-page  pottery info list-page", "              A list of records · Which records are there? · experimental · score 18"].join("\n"));
  });
});
