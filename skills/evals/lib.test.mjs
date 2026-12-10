import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blindLabels, clearlyDifferent, countTerms, extractJson, isEffectFinding, JUDGE_DIMENSIONS, leakTerms, parseTask, redact, reportedVerifyErrors, runNumbers, stats, summarize, withoutEffects, withoutTemplates } from "./lib.mjs";

describe("parseTask", () => {
  it("reads the Korean prompt and the requirements from the task files the runner sends", () => {
    for (const id of ["01-refund-dialog", "05-order-table-states", "06-error-and-empty-copy", "07-ops-dashboard", "08-payment-failure-causes", "09-member-comparison", "10-notice-list", "11-clinic-appointment-queue", "12-launch-landing", "13-company-story", "14-flashy-admin", "15-ink-background", "16-launch-landing-mobile"]) {
      const task = parseTask(id, readFileSync(new URL(`./tasks/${id}.md`, import.meta.url), "utf8"));
      expect(task.prompt).toMatch(/[가-힣]/);
      expect(task.promptEn).toMatch(/^[A-Z]/);
      expect(task.requirements.length).toBeGreaterThan(4);
      // The person's one answer to a run that stops to ask (run.mjs sends it in the same session).
      expect(task.answers).toMatch(/[가-힣]/);
    }
  });

  it("refuses a task without a prompt or requirements", () => {
    expect(() => parseTask("x", "# X\n\n## Requirements\n\n- a\n")).toThrow(/no "## Prompt"/);
    expect(() => parseTask("x", "# X\n\n## Prompt\n\n> do it\n")).toThrow(/no "## Requirements"/);
  });
});

describe("blinding", () => {
  it("gives unique labels that name no configuration", () => {
    const labels = blindLabels(27);
    expect(new Set(labels).size).toBe(27);
    for (const l of labels) expect(l).toMatch(/^run-[a-z]{4}$/);
  });

  it("takes skill names and skill talk out of the agent's report", () => {
    const text = "I followed pottery-build and pottery-immersive and .claude/skills/pottery/SKILL.md; 스킬에 따라 만들었어요. The skills said so.";
    expect(redact(text)).not.toMatch(/pottery-build|pottery-immersive|SKILL\.md|스킬|skills/);
  });
});

describe("numbers", () => {
  it("computes mean and sample deviation, skipping missing values", () => {
    expect(stats([2, 4, 6, null])).toEqual({ mean: 4, sd: 2, n: 3 });
    expect(stats([])).toEqual({ mean: null, sd: null, n: 0 });
  });

  it("claims a difference only when it is larger than the spread", () => {
    expect(clearlyDifferent({ mean: 8, sd: 0.5, n: 3 }, { mean: 6, sd: 1, n: 3 })).toBe(true);
    expect(clearlyDifferent({ mean: 8, sd: 2, n: 3 }, { mean: 7, sd: 1, n: 3 })).toBe(false);
  });

  it("reads the verify error count an agent reports, in English or Korean", () => {
    expect(reportedVerifyErrors("Typecheck passed.\n`pottery verify --changed`: 9 errors, 7 warnings")).toBe(9);
    expect(reportedVerifyErrors("pottery verify 결과 오류 0개, 경고 2개예요.")).toBe(0);
    expect(reportedVerifyErrors("pottery verify: no errors")).toBe(0);
    expect(reportedVerifyErrors("Typecheck: 3 errors. I did not open it in a browser.")).toBeNull();
    expect(reportedVerifyErrors("verify had 4 errors\nAfter the fix, verify: 0 errors")).toBe(0);
  });

  it("flags a report that does not match what verify found", () => {
    expect(runNumbers({ verify: { errors: 9, reported: 0 } }).verifyMisreported).toBe(1);
    expect(runNumbers({ verify: { errors: 9, reported: 9 } }).verifyMisreported).toBe(0);
    expect(runNumbers({ verify: { errors: 9, reported: null } }).verifyMisreported).toBeNull();
    expect(runNumbers({ verify: { errors: null, reported: 0 } }).verifyMisreported).toBeNull();
  });

  it("takes every page template out of the registry index for full-no-templates, and nothing else", () => {
    const index = {
      name: "@ptry/design-system",
      version: "0.3.0",
      items: [
        { name: "page-shell", exports: ["PageShell"] },
        { name: "stat", exports: ["Stat", "StatGroup"] },
        { name: "list-page", type: "registry:block" },
        { name: "dashboard-overview", template: { question: "How are things going?" } },
        { name: "settings-page", meta: { pottery: { template: {} } } },
        { name: "dashboard-comparison" },
      ],
    };
    const { index: kept, removed } = withoutTemplates(index, ["dashboard-comparison"]);
    expect(kept.items.map((i) => i.name)).toEqual(["page-shell", "stat"]);
    expect(removed.sort()).toEqual(["dashboard-comparison", "dashboard-overview", "list-page", "settings-page"]);
    expect(kept.version).toBe("0.3.0");
    expect(index.items).toHaveLength(6);
    expect(kept.templates).toBeUndefined();
  });

  it("empties the index's own list of templates, where the registry keeps them", () => {
    const index = { name: "ds", version: "0.3.0", items: [{ name: "page-shell" }], templates: [{ name: "list-page", kind: "template" }, { name: "queue-page", kind: "template" }] };
    const { index: kept, removed } = withoutTemplates(index);
    expect(kept.templates).toEqual([]);
    expect(kept.items.map((i) => i.name)).toEqual(["page-shell"]);
    expect(removed).toEqual(["list-page", "queue-page"]);
  });

  it("takes effects, recipes and the effects runtime out of the registry index, and leaves the motion base", () => {
    const index = {
      name: "ds",
      version: "0.3.0",
      items: [{ name: "button" }, { name: "motion-base" }, { name: "effects" }, { name: "grain", meta: { pottery: { effect: { kind: "pointwise" } } } }],
      effects: [{ name: "mesh-gradient", kind: "effect" }, { name: "bloom", kind: "effect" }],
      recipes: [{ name: "scroll-scene", kind: "recipe" }],
    };
    const { index: kept, removed } = withoutEffects(index, ["mesh-gradient"]);
    expect(kept.items.map((i) => i.name)).toEqual(["button", "motion-base"]);
    // Empty lists, so the CLI does not fall back to reading the sources.
    expect(kept.effects).toEqual([]);
    expect(kept.recipes).toEqual([]);
    expect(removed.sort()).toEqual(["bloom", "effects", "grain", "mesh-gradient", "scroll-scene"]);
    expect(index.effects).toHaveLength(2);
  });

  it("leaves an index that lists no effects without the keys", () => {
    const { index: kept, removed } = withoutEffects({ name: "ds", items: [{ name: "button" }] });
    expect(kept).toEqual({ name: "ds", items: [{ name: "button" }] });
    expect(removed).toEqual([]);
  });

  it("tells verify's effect and scene findings from the rest", () => {
    for (const kind of ["effect-budget", "effect-tier", "effect-not-blank", "text-over-effect", "text-in-effect", "context-loss", "no-third-party", "scene-keyboard", "scroll-hijack"]) expect(isEffectFinding(kind), kind).toBe(true);
    for (const kind of ["axe", "overflow", "clipped", "render", "console", "flow"]) expect(isEffectFinding(kind), kind).toBe(false);
  });

  it("reports the effects a run used and wrote, and verify's findings about them", () => {
    const numbers = runNumbers({ verify: { errors: 2, effectFindings: 2 }, immersive: { used: 3, customEffects: 1 } }, undefined, { impact: 7 });
    expect(numbers).toMatchObject({ effectFindings: 2, effectsUsed: 3, customEffects: 1, impact: 7 });
    expect(runNumbers({ verify: { errors: 0 } }).effectsUsed).toBeNull();
    expect(JUDGE_DIMENSIONS).toContain("impact");
  });

  it("counts a template's example words left in a run, longest first, as words or camelCase parts", () => {
    const terms = ["order", "orders", "주문", "주문번호", "refund rate"];
    const code = [
      'const orders = rows.filter((order) => order.status === "paid");',
      "export function OrderRow({ orderNumber }: Props) {}",
      "// border, ordering and recorder are not the word",
      'label: sample({ en: "Order number", ko: "주문번호" }), hint: "주문을 고른다", rate: "Refund rate"',
    ].join("\n");
    const { count, byTerm } = countTerms(code, terms);
    expect(byTerm).toEqual({ orders: 1, order: 5, 주문번호: 1, 주문: 1, "refund rate": 1 });
    expect(count).toBe(9);
    expect(countTerms("ORDER_ID and ORDERS", ["order"]).byTerm).toEqual({ order: 1 });
    expect(countTerms("", terms)).toEqual({ count: 0, byTerm: {} });
  });

  it("leaves out the sample words the request itself uses", () => {
    const { terms, excluded } = leakTerms(["Member", "members", "회원", "가입일", "탈퇴"], ["회원 두 명을 비교하는 화면을 만들어 줘.", "Compare two members side by side."]);
    expect(excluded).toEqual(["members", "회원"]);
    expect(terms).toEqual(["member", "가입일", "탈퇴"]);
    expect(leakTerms(["return", "반품"], []).terms).toEqual(["return", "반품"]);
  });

  it("puts sampleLeak among a run's numbers, empty when no template was installed", () => {
    expect(runNumbers({ sampleLeak: { templates: ["queue-page"], count: 3 } }).sampleLeak).toBe(3);
    expect(runNumbers({ sampleLeak: { templates: [], count: null } }).sampleLeak).toBeNull();
    expect(runNumbers(undefined).sampleLeak).toBeNull();
  });

  it("reads the last JSON block of a reply", () => {
    expect(extractJson('notes\n```json\n{"a":1}\n```\nmore\n```json\n{"b":2}\n```')).toEqual({ b: 2 });
  });

  it("summarizes runs per task and configuration", () => {
    const metrics = { drift: { errors: 1, warnings: 2, byRule: { "copy-terms": 1, "hardcoded-josa": 1 } }, copy: { oneLanguageSamples: 0 }, verify: { errors: 0 }, typecheck: { ok: true } };
    const agent = { total_cost_usd: 1.2, num_turns: 30, duration_ms: 600000 };
    const numbers = runNumbers(metrics, agent, { requirements: 8, fit: 7, accessibility: 7, system: 9, copy: 6, states: 5, design: 6 });
    expect(numbers).toMatchObject({ copyFindings: 2, typecheckOk: 1, minutes: 10, requirements: 8, fit: 7 });
    const table = summarize([
      { task: "01", config: "none", numbers },
      { task: "01", config: "full", numbers: { ...numbers, requirements: 10 } },
    ]);
    expect(table).toContain("| Measure | none | full |");
    expect(table).toContain("| requirements | 8.0 ± 0.0 | 10.0 ± 0.0 |");
    expect(table).toContain("| fit | 7.0 ± 0.0 | 7.0 ± 0.0 |");
  });

  it("asks the judge for every dimension it summarizes, fit included", () => {
    const judge = readFileSync(new URL("./judge.md", import.meta.url), "utf8");
    expect(JUDGE_DIMENSIONS).toContain("fit");
    for (const d of JUDGE_DIMENSIONS) {
      expect(judge).toContain(`| \`${d}\` |`);
      expect(judge).toContain(`"${d}": 0`);
    }
  });
});
