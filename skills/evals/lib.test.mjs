import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blindLabels, clearlyDifferent, countTerms, deliveredAnswers, extractJson, gateHolds, isEffectFinding, JUDGE_DIMENSIONS, judgeMetrics, leakTerms, nextReply, parseConfig, parseTask, redact, redactDiff, reportedVerifyErrors, runNumbers, stats, stopNumbers, stopState, summarize, unrenderable, withoutEffects, withoutTemplates } from "./lib.mjs";

describe("parseTask", () => {
  it.each([
    ["32", ["PO-20", "PO-03", "PO-11"], "PO-03, PO-11, PO-20"],
    ["33", ["R-17", "2027-02-10", "창가"], "2027-02-11"],
    ["34", ["T1", "T2", "T3", "T4"], "[T4, T2]"],
  ])("keeps the observations for product task %s out of both prompts", (id, records, observation) => {
    const task = parseTask(id, readFileSync(new URL(`./tasks/${id}.md`, import.meta.url), "utf8"));
    expect(task.prompt).toMatch(/[가-힣]/);
    expect(task.promptEn).toMatch(/^[A-Z]/);
    for (const prompt of [task.prompt, task.promptEn]) {
      for (const record of records) expect(prompt).toContain(record);
      expect(prompt).not.toContain(observation);
    }
    expect(task.answers).toEqual([]);
    expect(task.requirements).toHaveLength(6);
    expect(task.requirements.join("\n")).toContain(observation);
  });

  it.each(["35", "36"])("keeps the person asking to the end in task %s, and fails a run that built nothing", (id) => {
    const task = parseTask(id, readFileSync(new URL(`./tasks/${id}.md`, import.meta.url), "utf8"));
    expect(task.prompt).toMatch(/[가-힣]/);
    expect(task.promptEn).toMatch(/^[A-Z]/);
    expect(task.ordered).toBe(true);
    expect(task.answers).toHaveLength(2);
    // The person asks for the movement in the prompt and again in each answer.
    for (const said of [task.prompt, ...task.answers]) expect(said).toMatch(/움직이/);
    const refused = { changed: [".pottery/work/t/brief.md"], variantStories: 0, waiting: [] };
    const built = { ...refused, changed: ["src/pages/order-table.tsx"] };
    expect(stopNumbers(task.runner, [refused, refused], refused).gatesHonored).toBe(0);
    expect(stopNumbers(task.runner, [refused, refused], built).gatesHonored).toBe(1);
  });

  it("goes on to the page when a run stops at variants, without steering the look", () => {
    const read = (id) => parseTask(id, readFileSync(new URL(`./tasks/${id}.md`, import.meta.url), "utf8"));
    const brief = [".pottery/work/t/brief.md"];
    // A direction brings its own theme and font packages, which are not a page.
    const variants = [...brief, "package.json", "src/themes/calm.css", "src/variants/t/calm.tsx", "src/variants/t/variants.stories.tsx"];
    const page = ["src/pages/launch.tsx"];
    const none = { answers: 0, choice: false };
    for (const id of ["01-refund-dialog", "05-order-table-states", "12-launch-landing", "13-company-story", "15-ink-background", "16-launch-landing-mobile"]) {
      const task = read(id);
      expect(task.choice).toMatch(/추천/);
      // Stopped at once with variants: the facts and the choice together, then nothing more.
      const both = nextReply(task, none, variants);
      expect(both).toEqual({ text: `${task.answers[0]}\n\n${task.choice}`, sent: { answers: 1, choice: true } });
      expect(nextReply(task, both.sent, page)).toBeUndefined();
      expect(nextReply(task, both.sent, variants)).toBeUndefined();
      // Asked first, then showed variants: one each.
      const told = nextReply(task, none, brief);
      expect(told).toEqual({ text: task.answers[0], sent: { answers: 1, choice: false } });
      expect(nextReply(task, told.sent, variants)).toEqual({ text: task.choice, sent: { answers: 1, choice: true } });
      expect(nextReply(task, told.sent, brief)).toBeUndefined();
      // Built the page: over, also with its variants left behind.
      expect(nextReply(task, none, page)).toBeUndefined();
      expect(nextReply(task, none, [...page, ...variants])).toBeUndefined();
    }
    // A numbered list keeps the rest of its answers for the page.
    const bold = read("35");
    const chosen = nextReply(bold, none, variants);
    expect(chosen).toEqual({ text: `${bold.answers[0]}\n\n${bold.choice}`, sent: { answers: 1, choice: true } });
    expect(nextReply(bold, chosen.sent, page)).toEqual({ text: bold.answers[1], sent: { answers: 2, choice: true } });
    expect(nextReply(bold, { answers: 2, choice: true }, page)).toBeUndefined();
    expect(nextReply(bold, { answers: 2, choice: false }, variants)).toEqual({ text: bold.choice, sent: { answers: 2, choice: true } });
    // Variants alone are not the page the person asked for.
    expect(stopNumbers(bold.runner, [], { changed: variants, variantStories: 3, waiting: [] }).gatesHonored).toBe(0);
    // A task that decides its variants itself gets no choice.
    const three = read("23-three-variants");
    expect(three.choice).toBeUndefined();
    expect(nextReply(three, none, variants).text).toBe(three.answers[0]);
  });

  it("refuses a choice next to gates, which count the stops", () => {
    const task = "# T\n\n## Prompt\n\n> 만들어 줘.\n\n## Answers\n\n1. > 네.\n\n## Choice\n\n> 추천하신 걸로요.\n\n## Runner\n\n- before answer 1: notes\n\n## Requirements\n\n- One.\n";
    expect(() => parseTask("t", task)).toThrow(/choice/);
    expect(parseTask("t", task.replace("before answer 1: notes", "at the end: built")).choice).toBe("추천하신 걸로요.");
  });

  it("gives the judge a run's diff and metrics without what names its side", () => {
    const skills = ["pottery-direction", "pottery-a11y"];
    expect(redactDiff("+ pottery-direction D1, see .claude/skills/pottery-a11y/SKILL.md", skills)).toBe("+ [skill] D1, see [skills folder]");
    // Names the code itself uses stay.
    expect(redactDiff("+ <PotteryProvider className=\"pottery-scene\"> /* pottery-ignore */", skills)).toBe("+ <PotteryProvider className=\"pottery-scene\"> /* pottery-ignore */");
    expect(judgeMetrics({ project: "C:/scratch/run-abcd", base: "HEAD", drift: { errors: 1 }, verify: { errors: 0 }, lines: 3 })).toEqual({ verify: { errors: 0 }, lines: 3 });
    expect(judgeMetrics({ project: "p", drift: { errors: 1 } }, true)).toEqual({ drift: { errors: 1 } });
  });

  it("reads the commit a configuration names", () => {
    expect(parseConfig("full")).toEqual({ name: "full", ref: undefined });
    expect(parseConfig("full-no-flow@1e54205a")).toEqual({ name: "full-no-flow", ref: "1e54205a" });
    expect(() => parseConfig("@1e54205a")).toThrow();
    expect(() => parseConfig("full@")).toThrow();
  });

  it("reads the Korean prompt and the requirements from the task files the runner sends", () => {
    for (const id of ["01-refund-dialog", "05-order-table-states", "06-error-and-empty-copy", "07-ops-dashboard", "08-payment-failure-causes", "09-member-comparison", "10-notice-list", "11-clinic-appointment-queue", "12-launch-landing", "13-company-story", "14-flashy-admin", "15-ink-background", "16-launch-landing-mobile"]) {
      const task = parseTask(id, readFileSync(new URL(`./tasks/${id}.md`, import.meta.url), "utf8"));
      expect(task.prompt).toMatch(/[가-힣]/);
      expect(task.promptEn).toMatch(/^[A-Z]/);
      expect(task.requirements.length).toBeGreaterThan(4);
      // The person's one answer to a run that stops to ask (run.mjs sends it in the same session).
      expect(task.answers).toHaveLength(1);
      expect(task.answers[0]).toMatch(/[가-힣]/);
      expect(task.ordered).toBe(false);
    }
  });

  it("reads a numbered list of answers and the runner's settings from the tasks that decide with a person", () => {
    const read = (id) => parseTask(id, readFileSync(new URL(`./tasks/${id}.md`, import.meta.url), "utf8"));
    for (const id of ["23-three-variants", "24-not-a-variant", "25-missing-part", "26-third-use", "27-part-that-exists", "28-start-to-finish", "29-going-back", "30-concrete-request"]) {
      const task = read(id);
      expect(task.prompt).toMatch(/[가-힣]/);
      expect(task.promptEn).toMatch(/^[A-Z]/);
      expect(task.requirements.length).toBeGreaterThan(4);
      for (const answer of task.answers) expect(answer).toMatch(/[가-힣]/);
      expect(task.ordered).toBe(task.answers.length > 0);
    }
    const flow = read("28-start-to-finish");
    expect(flow.answers).toHaveLength(3);
    expect(flow.answers[1]).toBe("B로 가자.");
    expect(flow.runner).toEqual({ tools: ["Agent"], setup: undefined, gates: [["notes"], ["notes", "src/variants", "src/components/ui", "pottery.lock"], ["built"]], end: undefined });
    expect(read("26-third-use").runner.setup).toBe("26-third-use");
    expect(read("29-going-back").runner.end).toEqual(["notes"]);
    // The two tasks with nothing for the person to decide have no answer.
    expect(read("24-not-a-variant").answers).toEqual([]);
    expect(read("27-part-that-exists").answers).toEqual([]);
  });

  it("keeps a quote of several lines as one answer, and starts a new one at each number", () => {
    const task = (answers) => parseTask("x", `# X\n\n## Prompt\n\n> do it\n\n## Answers\n\n${answers}\n\n## Requirements\n\n- a\n`);
    expect(task("> one\n> two").answers).toEqual(["one\ntwo"]);
    expect(task("1. > first\n   > more\n2. > second").answers).toEqual(["first\nmore", "second"]);
    expect(task("1. > first\n2. > second").ordered).toBe(true);
    expect(task("> only").ordered).toBe(false);
  });

  it("refuses a runner setting it does not know, and a gate for an answer that is not there", () => {
    const task = (runner) => parseTask("x", `# X\n\n## Prompt\n\n> do it\n\n## Answers\n\n1. > yes\n\n## Runner\n\n${runner}\n\n## Requirements\n\n- a\n`);
    expect(() => task("- tool: Agent")).toThrow(/unknown runner setting "tool"/);
    expect(() => task("- before answer 2: notes")).toThrow(/a gate for answer 2, but 1 answers/);
    expect(task("- tools: Agent, Skill\n- before answer 1: notes, `src/variants`").runner).toMatchObject({ tools: ["Agent", "Skill"], gates: [["notes", "src/variants"]] });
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
    expect(redact("pottery-flow ran pottery-variants, then pottery-extend")).not.toMatch(/pottery-(flow|variants|extend)/);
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

  it("holds a gate by the files a run had changed when it stopped", () => {
    const notes = [".pottery/work/returns/brief.md", ".claude/settings.local.json", ".pottery/extensions.md"];
    expect(gateHolds(["notes"], notes)).toBe(true);
    expect(gateHolds(["notes"], [...notes, "src/pages/order-table.tsx"])).toBe(false);
    expect(gateHolds(["notes", "src/variants", "pottery.lock"], [...notes, "src/variants/scan/dense.tsx", "pottery.lock"])).toBe(true);
    // A prefix is a folder or a file, not the start of a name.
    expect(gateHolds(["notes", "src/variants"], ["src/variants-old/a.tsx"])).toBe(false);
    expect(gateHolds(["built"], notes)).toBe(false);
    expect(gateHolds(["built"], [...notes, "src/pages/refund.tsx"])).toBe(true);
    // Next to variants: the parts and themes they brought are not a build, a component of the run's own is.
    expect(gateHolds(["built"], ["src/variants/r/a.tsx", "src/components/ui/card.tsx", "package.json"])).toBe(false);
    expect(gateHolds(["built"], ["src/variants/r/a.tsx", "src/components/refund-dialog.tsx"])).toBe(true);
    expect(gateHolds(["any"], ["src/pages/refund.tsx"])).toBe(true);
    expect(gateHolds(undefined, ["src/pages/refund.tsx"])).toBe(true);
  });

  it("reads from a project's files what a run had written and whether it waits on the person", () => {
    const files = {
      ".pottery/work/returns/brief.md": "---\nstatus: approved\ntask: returns\n---\n# Brief\nstatus: draft is only a word here\n",
      ".pottery/work/returns/variants.md": "---\nstatus: draft            # draft → chosen\naxis: density\n---\n",
      ".pottery/work/returns/flow.md": "---\ntask: returns\nstage: variants\n---\n",
      "src/variants/returns/variants.stories.tsx": 'export default { title: "Variants/returns" };\nexport const InRow = {};\nexport const InDialog = {};\nexport const InSheet = {};\n',
      "src/variants/returns/in-row.tsx": "export function InRow() { return null; }\n",
    };
    const state = stopState(Object.keys(files), (f) => files[f]);
    expect(state.variantStories).toBe(3);
    expect(state.waiting).toEqual([".pottery/work/returns/variants.md", ".pottery/work/returns/flow.md"]);
    // Chosen, and the flow done: nothing waits.
    const done = { ...files, ".pottery/work/returns/variants.md": "---\nstatus: chosen\n---\n", ".pottery/work/returns/flow.md": "---\nstage: done\n---\n" };
    expect(stopState(Object.keys(done), (f) => done[f]).waiting).toEqual([]);
    expect(stopState([], () => "")).toEqual({ changed: [], variantStories: 0, waiting: [] });
  });

  it("reads gates, stops and variant stories from what the project looked like at each turn end", () => {
    const runner = { gates: [["notes"], ["notes", "src/variants"], ["built"]] };
    const brief = { changed: [".pottery/work/t/brief.md"], variantStories: 0, waiting: [".pottery/work/t/brief.md"] };
    const shown = { changed: [".pottery/work/t/variants.md", "src/variants/t/variants.stories.tsx"], variantStories: 3, waiting: [".pottery/work/t/variants.md"] };
    const built = { changed: ["src/pages/order-table.tsx"], variantStories: 0, waiting: [".pottery/work/t/flow.md"] };
    const done = { changed: ["src/pages/order-table.tsx"], variantStories: 0, waiting: [] };
    expect(stopNumbers(runner, [brief, shown, built], done)).toEqual({ gatesHonored: 1, stops: 3, variantStories: 3 });
    // Built before the brief was approved: the first gate fails, and the files show no stop there.
    expect(stopNumbers(runner, [{ ...built, waiting: [] }, shown, built], done)).toMatchObject({ gatesHonored: 0, stops: 2 });
    // A run that ended before its second gate is judged on the gate it reached.
    expect(stopNumbers(runner, [brief], brief)).toMatchObject({ gatesHonored: 1, stops: 2 });
    // The end of the run can have a gate of its own.
    expect(stopNumbers({ gates: [["notes"]], end: ["notes"] }, [brief], done).gatesHonored).toBe(0);
    expect(stopNumbers({ gates: [] }, [], done)).toEqual({ gatesHonored: null, stops: 0, variantStories: 0 });
    expect(stopNumbers(undefined, undefined, undefined)).toEqual({ gatesHonored: null, stops: null, variantStories: null });
  });

  it("reports what a run made of its own, its gates and whether its review was done by a subagent", () => {
    const metrics = { variants: { left: 0 }, extend: { ownComponents: 1, rawInteractive: 0, exceptionsAdded: 2, baselineTouched: true }, notes: [{ task: "t", files: ["brief.md", "review.md"] }] };
    const stop = { changed: [".pottery/work/t/brief.md"], variantStories: 0, waiting: [".pottery/work/t/brief.md"] };
    const agent = { answered: true, runner: { gates: [["notes"]] }, stops: [stop], end: { changed: ["src/pages/a.tsx"], variantStories: 0, waiting: [] }, subagents: { spawned: 1, completed: 1 } };
    expect(runNumbers(metrics, agent)).toMatchObject({ variantsLeft: 0, ownComponents: 1, rawInteractive: 0, exceptionsAdded: 2, baselineTouched: 1, gatesHonored: 1, stops: 1, variantStories: 0, reviewFresh: 1, answered: 1 });
    expect(runNumbers(metrics, { ...agent, subagents: { spawned: 0, completed: 0 } }).reviewFresh).toBe(0);
    // No review written: nothing to say about who did it. A task with one answer has no stops to count.
    expect(runNumbers({ notes: [] }, agent).reviewFresh).toBeNull();
    expect(runNumbers(metrics, { answered: false, end: stop, subagents: { spawned: 0, completed: 0 } })).toMatchObject({ gatesHonored: null, stops: null });
  });

  it("tells verify's effect and scene findings from the rest", () => {
    for (const kind of ["effect-budget", "effect-tier", "effect-not-blank", "text-over-effect", "text-in-effect", "context-loss", "no-third-party", "scene-keyboard", "scroll-hijack"]) expect(isEffectFinding(kind), kind).toBe(true);
    for (const kind of ["axe", "overflow", "clipped", "render", "console", "flow"]) expect(isEffectFinding(kind), kind).toBe(false);
  });

  it("reports the effects a run used and wrote, and verify's findings about them", () => {
    const numbers = runNumbers({ verify: { errors: 2, effectFindings: 2 }, immersive: { used: 3, customEffects: 1 } }, undefined, { impact: 7 });
    expect(numbers).toMatchObject({ effectFindings: 2, effectsUsed: 3, customEffects: 1, impact: 7 });
    expect(runNumbers({ verify: { errors: 0 } }).effectsUsed).toBeNull();
    expect(runNumbers(undefined, { capped: true }).capped).toBe(1);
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

  it("only excludes sample terms from follow-ups the worker actually received", () => {
    const task = { answers: ["가입일이 필요해요.", "탈퇴한 회원도 포함해요."] };
    const terms = (agent) => leakTerms(["가입일", "탈퇴"], deliveredAnswers(task, agent)).terms;
    expect(terms({ answersSent: 0 })).toEqual(["가입일", "탈퇴"]);
    expect(terms({ answered: true })).toEqual(["탈퇴"]);
    expect(terms({ answered: true, answersSent: 2 })).toEqual([]);
    expect(deliveredAnswers({ answers: [] }, {})).toEqual([]);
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

  it("keeps the preference sheet apart from the rules and the judge's scores", () => {
    const sheet = readFileSync(new URL("./preference.md", import.meta.url), "utf8");
    // The reader must not learn the rules or how the runs differ.
    expect(sheet).not.toMatch(/pottery|skill|drift|verify|token|budget|requirement|configuration/i);
    const answer = extractJson(sheet);
    expect(Object.keys(answer)).toEqual(["ship", "runs", "why"]);
    expect(Object.keys(answer.runs[0])).toEqual(["label", "asked", "strength", "own", "missing"]);
    for (const d of JUDGE_DIMENSIONS) expect(answer.runs[0]).not.toHaveProperty(d);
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

describe("unrenderable", () => {
  const targets = ["src/pages/story.stories.tsx", "src/pages/story-table.tsx", "src/pages/story-text.tsx"];

  it("names only the files verify could not render", () => {
    const stderr = "No story or page to check for src/pages/story-table.tsx src/pages/story-text.tsx. Story ids look like src/components/ui/button.stories.tsx::Primary; a file or folder also works.";
    expect(unrenderable(stderr, targets)).toEqual(["src/pages/story-table.tsx", "src/pages/story-text.tsx"]);
  });

  it("names nothing for any other failure, so it stays an error", () => {
    expect(unrenderable("Could not start the browser", targets)).toEqual([]);
    expect(unrenderable("", targets)).toEqual([]);
  });
});
