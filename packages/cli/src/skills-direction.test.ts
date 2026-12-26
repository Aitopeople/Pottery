import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

/** The check at the start of pottery-build and after its draft: scripts/direction.mjs, run as an agent runs it. */
const skills = resolve(import.meta.dirname, "../../../skills");
let project: string;
let work: string;
beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "pottery-direction-"));
  work = join(project, ".pottery", "work", "bakery");
  mkdirSync(work, { recursive: true });
});
afterEach(() => rmSync(project, { recursive: true, force: true }));

const run = (task = "bakery", script = join(skills, "pottery-build/scripts/direction.mjs"), ...flags: string[]) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, ...(task ? [task] : []), ...flags], { cwd: project, encoding: "utf8" });
  return { status, out: stdout + stderr };
};
const png = (seed: string) => Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.from(seed)]);
const names = ["envelope", "cut-loaf", "alley"];
const images = (list = names) => { for (const name of list) for (const view of ["desktop", "360"]) writeFileSync(join(work, `${name}-${view}.png`), png(name + view)); };
const design = (head: Record<string, string> = {}, { options = names, choice = "- Why: 문 앞의 봉투는 새벽 배송에만 있다.\n- Dropped cut-loaf: 다른 빵집도 쓸 수 있다.\n- Dropped alley: 목적이 늦게 읽힌다.", assumptions = "- 출근 전에 휴대폰으로 본다." } = {}) =>
  writeFileSync(join(work, "design.md"), [
    "---", ...Object.entries({ task: "bakery", status: "chosen", compare: "screens", chosen: "envelope", "chosen-by": "agent", ...head }).map(([k, v]) => `${k}: ${v}`), "---",
    "# Design: 새벽 배송", "## Facts", "- 새벽 4시에 굽는다.", "## Assumptions", assumptions, "## Options", ...options.map((n) => `- **${n}**: 출발점. Lead: 봉투.`), "## Choice", choice, "",
  ].join("\n"));

const five = ["envelope", "clock", "loaf", "doubt", "map"];
const flows = ["봉투가 열리며 내려간다", "1시부터 6시까지 시간순", "단면에서 재료로", "의심 하나씩 답하기", "골목을 따라 주문까지"];
const directions = (head: Record<string, string> = {}, { list = five, flow = flows, choice = "- Expected: loaf, 어느 빵집이나 빵 사진으로 연다.\n- Why: 문 앞의 봉투는 새벽 배송에만 있다." } = {}) => {
  design({ compare: "directions", ...head }, { options: list, choice });
  const file = join(work, "design.md");
  writeFileSync(file, list.reduce((text, name, i) => text.replace(`- **${name}**: 출발점. Lead: 봉투.`, `- **${name}**: Lead: 봉투. Flow: ${flow[i]}. Character: 조용함.`), readFileSync(file, "utf8")));
};
const critique = (...rounds: Record<string, string>[]) => writeFileSync(join(work, "critique.md"), ["# Critique", ...rounds.flatMap((round, i) => [`## Round ${i + 1}`, "", ...Object.entries({ Judge: "fresh", Verdict: "refine", Weakest: "주문 버튼이 늦다.", Do: "버튼을 올린다.", ...round }).map(([k, v]) => `- ${k}: ${v}`), ""])].join("\n"));
const draft = () => run("bakery", undefined, "--draft");

it("passes five directions in words with a choice, without any image", () => {
  directions();
  const { status, out } = run();
  expect(out).toContain("Direction check passed: envelope, chosen from envelope, clock, loaf, doubt, map, in words.");
  expect(out).toContain("pottery find --kind template <purpose>");
  expect(out).toContain("have it judged before you polish it");
  expect(status).toBe(0);
});

it.each([
  ["there are four", () => directions({}, { list: five.slice(0, 4) }), "Options lists 4 of the 5 directions"],
  ["one does not say how the page runs", () => directions({}, { flow: [...flows.slice(0, 4), ""] }), 'option "map" does not say how the page runs from top to bottom'],
  ["two run in the same order", () => directions({}, { flow: [...flows.slice(0, 4), flows[0]] }), "map runs in the same order as envelope"],
  ["the expected one is not named", () => directions({}, { choice: "- Why: 새벽 배송에만 있다." }), "name the direction any page like this would have"],
  ["the expected one is chosen", () => directions({ chosen: "loaf" }), "loaf is the one you marked as expected: say which habits of such a page you leave out"],
  ["nothing says why", () => directions({}, { choice: "- Expected: loaf" }), "say why it was chosen"],
])("stops five directions when %s", (_, change, message) => {
  change();
  const { status, out } = run();
  expect(out).toContain(message);
  expect(status).toBe(1);
});

it("takes the expected one when the record says what makes it this product's", () => {
  const own = (text: string) => ({ choice: `- Expected: loaf, 어느 빵집이나 빵 사진으로 연다.\n- Why: 빵은 눈으로 고른다.\n- Own: ${text}` });
  directions({ chosen: "loaf" }, own("장점 세 칸을 빼고 오늘 구운 빵과 나온 시각을 보인다."));
  expect(run()).toMatchObject({ status: 0, out: expect.stringContaining("Direction check passed: loaf, chosen from envelope, clock, loaf, doubt, map, in words; it is the expected one.") });
  for (const empty of ["<the habits of such a page left out>", "none", "없음."]) {
    directions({ chosen: "loaf" }, own(empty));
    expect(run().status).toBe(1);
  }
});

it("lets the person have the expected one", () => {
  directions({ chosen: "loaf", "chosen-by": "person" }, { choice: "- Why: 사용자가 골랐다.\n- Words: “빵 사진으로 가자”" });
  expect(run().status).toBe(0);
});

it("holds the draft until it has been judged, and passes it on refine", () => {
  directions();
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining("nobody has judged the draft") });
  critique({});
  expect(draft()).toMatchObject({ status: 0, out: expect.stringContaining("Draft check passed: refine after 1 round.") });
  critique({ Judge: "**self**" });
  expect(draft().out).toContain("You judged it yourself: say so in the report.");
});

it("asks for another draft on change, three rounds at most", () => {
  directions();
  critique({ Verdict: "change" });
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining("round 1 says change: choose another direction in design.md, draft the page again") });
  critique({ Verdict: "change" }, { Verdict: "refine" });
  expect(draft().status).toBe(0);
  critique({ Verdict: "change" }, { Verdict: "change" }, { Verdict: "change" });
  expect(draft()).toMatchObject({ status: 0, out: expect.stringContaining("go on with the best draft") });
});

it("leaves a direction the person chose to them when the critique says change", () => {
  const choice = "- Why: 사용자가 골랐다.\n- Words: “봉투로 가자”";
  directions({ "chosen-by": "person" }, { choice });
  critique({ Verdict: "change" });
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining("the person chose this direction") });
  directions({ "chosen-by": "person" }, { choice: `${choice}\n\n## Answers\n\n- Round 1: 그래도 이 방향이 맞다.` });
  expect(draft().status).toBe(1);
  directions({ "chosen-by": "person" }, { choice: `${choice}\n\n## Answers\n\n- Round 1: “그대로 가되 버튼만 올려 줘”` });
  expect(draft()).toMatchObject({ status: 0, out: expect.stringContaining("The person keeps this direction") });
  // An agent cannot talk itself out of a change.
  directions({}, { choice: "- Expected: loaf, 흔하다.\n- Why: 새벽에만 있다.\n\n## Answers\n\n- Round 1: “괜찮다”" });
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining("choose another direction in design.md") });
});

it.each([
  ["bold", "**Lead**: 봉투. **Flow**: $. **Character**: 조용함."],
  ["bold with the colon", "**Lead:** 봉투. **Flow:** $. **Character:** 조용함."],
  ["a dash", "Lead — 봉투. Flow — $. Character — 조용함."],
])("reads labels set in %s", (_, line) => {
  directions({ chosen: "`envelope`", status: "Chosen" });
  const file = join(work, "design.md");
  writeFileSync(file, five.reduce((text, name, i) => text.replace(new RegExp(`^- \\*\\*${name}\\*\\*:.*$`, "m"), `- **${name}**: ${line.replace("$", flows[i])}`), readFileSync(file, "utf8")));
  expect(run()).toMatchObject({ status: 0 });
  writeFileSync(file, readFileSync(file, "utf8").replace(flows[1], flows[0]));
  expect(run().out).toContain("clock runs in the same order as envelope");
});

it("reads a numbered list under Do, and words in straight single quotes", () => {
  directions({ "chosen-by": "person" }, { choice: "- Why: 골랐다.\n- Words: '봉투로 가자'" });
  critique({ Do: "\n1. 버튼: 위로 올린다.\n2. 가격을 줄인다." });
  expect(draft().status).toBe(0);
});

it("does not take the critique of one direction for a draft of another", () => {
  const judged = (...rounds: [string, string][]) => writeFileSync(join(work, "critique.md"), rounds.map(([of, verdict], i) => `## Round ${i + 1}: ${of}\n\n- Judge: fresh\n- Verdict: ${verdict}\n- Weakest: 버튼이 늦다.\n- Do: 올린다.\n`).join("\n"));
  const asked = { choice: "- Why: 사용자가 원했다.\n- Words: “시계로 가자”" };
  directions();
  judged(["envelope", "refine"]);
  expect(draft().status).toBe(0);
  directions({ chosen: "clock", "chosen-by": "person" }, asked);
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining("round 1 judged envelope, and clock is chosen now: draft clock and have that judged") });
  judged(["envelope", "refine"], ["clock", "refine"]);
  expect(draft().status).toBe(0);
  // The best draft may be an earlier one, and a heading without a name says nothing either way.
  judged(["clock", "refine"], ["envelope", "refine"]);
  expect(draft().status).toBe(0);
  judged(["", "refine"]);
  expect(draft().status).toBe(0);
  for (const heading of ["\"envelope\"", "(envelope)", "envelope (first draft)", "**envelope**.", "Envelope — first"]) {
    judged([heading, "refine"]);
    expect(draft().out).toContain("round 1 judged envelope, and clock is chosen now");
  }
  // The judged direction was replaced by the person's wish instead of kept beside it.
  directions({ chosen: "sale", "chosen-by": "person" }, { ...asked, list: ["sale", ...five.slice(1)] });
  judged(["envelope", "refine"]);
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining('round 1 is headed "envelope", which is not under Options') });
});

it("counts the rounds of a direction the person asked for on their own", () => {
  const rounds = (...list: [string, string][]) => writeFileSync(join(work, "critique.md"), list.map(([of, verdict], i) => `## Round ${i + 1}: ${of}\n\n- Judge: fresh\n- Verdict: ${verdict}\n- Weakest: 버튼이 늦다.\n- Do: 올린다.\n`).join("\n"));
  directions({ chosen: "clock", "chosen-by": "person" }, { choice: "- Why: 사용자가 원했다.\n- Words: “시계로 가자”" });
  rounds(["envelope", "change"], ["doubt", "refine"], ["clock", "change"]);
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining("round 3 says change, and the person chose this direction") });
  rounds(["envelope", "change"], ["doubt", "refine"], ["clock", "change"], ["clock", "change"], ["clock", "change"]);
  expect(draft()).toMatchObject({ status: 0, out: expect.stringContaining("The rounds are used up") });
  // The agent's own choice has three in all, and ends on a draft somebody judged.
  directions({ chosen: "clock" });
  rounds(["envelope", "change"], ["doubt", "change"], ["map", "refine"]);
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining("choose a direction whose draft was judged") });
});

it("keeps the person's quoted answer beside what the new pictures show", () => {
  directions({ "chosen-by": "person" }, { choice: "- Why: 골랐다.\n- Words: “봉투로 가자”\n\n## Answers\n\n- Round 1: “그대로 가 줘”\n- Round 1: 버튼이 첫 화면에 보인다." });
  critique({ Verdict: "change" });
  expect(draft().status).toBe(0);
});

it("asks for no picture of what the person wanted after three drawn screens were judged", () => {
  const choice = "- Why: 사용자가 원했다.\n- Words: “글자로만 가자”\n- Dropped envelope: 원하지 않는다.\n- Dropped cut-loaf: 흔하다.\n- Dropped alley: 늦다.";
  images();
  design({ chosen: "words-only", "chosen-by": "person" }, { options: [...names, "words-only"], choice });
  expect(run().out).toContain("no words-only-desktop.png");
  critique({});
  expect(run().status).toBe(0);
});

it("keeps the comparison when the person's words change a page whose draft was judged", () => {
  design({ compare: "none", chosen: "" }, { options: [], choice: "- Reason: 사용자가 정했다.\n- Words: “처음 말한 대로 크게”" });
  expect(run().status).toBe(0);
  critique({});
  expect(run()).toMatchObject({ status: 1, out: expect.stringContaining("a draft of this page was already judged: keep its directions under Options") });
});

it.each([
  ["a verdict of its own", { Verdict: "good" }, '"- Verdict:" is not refine or change'],
  ["no judge", { Judge: "" }, '"- Judge:" is not fresh or self'],
  ["nothing weak", { Weakest: "" }, "does not name the weakest thing"],
  ["the example's marks", { Do: "<for refine, at most three changes>" }, "does not say what to do"],
])("does not take a critique with %s", (_, round, message) => {
  directions();
  critique(round);
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining(message) });
});

it("checks the direction before the draft, and judges no design the person settled", () => {
  critique({});
  expect(draft()).toMatchObject({ status: 1, out: expect.stringContaining("there is no design.md") });
  rmSync(join(work, "critique.md"));
  design({ compare: "none", chosen: "" }, { options: [], choice: "- Reason: 시안이 모두 정했다.\n- Words: “이 시안 그대로 만들어 줘”" });
  expect(draft()).toMatchObject({ status: 0, out: expect.stringContaining("the person settled the design") });
});

it("reads the critique as the file for the critic shows it", () => {
  const example = /```markdown\n([\s\S]*?)```/.exec(readFileSync(join(skills, "pottery-direction/references/critique.md"), "utf8"))![1];
  directions();
  writeFileSync(join(work, "critique.md"), example);
  expect(draft().out).toContain("round 1 does not name the weakest thing");
  writeFileSync(join(work, "critique.md"), example.replace("<the direction's name>", "envelope").replace("<refine or change>", "refine").replace(/<[^<>\n]+>/g, "내용"));
  expect(draft().status).toBe(0);
});

it("sends a page with no record back, without naming where the examples are", () => {
  const { status, out } = run();
  expect(status).toBe(1);
  expect(out).toContain("there is no design.md");
  expect(out).toContain("pottery-direction D1, D7 and D11");
  expect(out).not.toMatch(/--kind|looks\.md|catalog\.md/);
});

it("passes three pictured first screens with a choice, and only then lists the examples", () => {
  design();
  images();
  const { status, out } = run();
  expect(out).toContain("Direction check passed: envelope, chosen from envelope, cut-loaf, alley.");
  for (const kind of ["template", "effect", "recipe"]) expect(out).toContain(`pottery find --kind ${kind} <purpose>`);
  expect(out).toContain("pottery-immersive/references/looks.md");
  expect(status).toBe(0);
});

it.each([
  ["an image is missing", () => rmSync(join(work, "alley-360.png")), "no alley-360.png"],
  ["two are the same picture", () => writeFileSync(join(work, "alley-desktop.png"), png("envelopedesktop")), "alley-desktop.png is the same picture as envelope-desktop.png"],
  ["a file only has the name of an image", () => writeFileSync(join(work, "alley-desktop.png"), "alley"), "alley-desktop.png is not an image"],
  ["there are two options", () => design({}, { options: ["envelope", "cut-loaf"] }), "Options lists 2 of the 3 first screens"],
  ["nothing is chosen", () => design({ chosen: "" }), "nothing is chosen yet"],
  ["the choice is not an option", () => design({ chosen: "oven" }), "chosen: oven is not one of the options"],
  ["the person has not answered", () => design({ status: "draft" }), "status: is draft, not chosen"],
  ["a dropped option has no reason", () => design({}, { choice: "- Why: 새벽 배송에만 있다.\n- Dropped alley: 늦게 읽힌다." }), "say why cut-loaf was dropped"],
  ["the assumptions were left as the template has them", () => design({}, { assumptions: "- <who comes, when and on what>" }), '"## Assumptions" is empty'],
  ["the person's choice has no quote", () => design({ "chosen-by": "person" }), "a choice the person made quotes them"],
  ["the kind of comparison is unknown", () => design({ compare: "quick" }), "compare: is not directions, layouts, screens or none"],
])("stops when %s", (_, change, message) => {
  design();
  images();
  change();
  const { status, out } = run();
  expect(out).toContain(message);
  expect(out).not.toContain("--kind template");
  expect(status).toBe(1);
});

it("takes two layouts in words for a work screen, without images", () => {
  design({ compare: "layouts", chosen: "queue" }, { options: ["queue", "board"], choice: "- Why: 급한 순서로 본다.\n- Dropped board: 담당자가 한 명뿐이다." });
  expect(run()).toMatchObject({ status: 0, out: expect.stringContaining("queue, chosen from queue, board, in words") });
  design({ compare: "layouts", chosen: "queue" }, { options: ["queue"], choice: "- Why: 급한 순서로 본다." });
  expect(run().out).toContain("Options lists 1 of the 2 layouts in words");
});

it("lets the comparison go only with a reason and the person's own words", () => {
  design({ compare: "none", chosen: "" }, { options: [], choice: "- Reason: 시안이 주인공, 배치, 서체를 모두 정했다." });
  expect(run().out).toContain("quoting what the person said");
  design({ compare: "none", chosen: "" }, { options: [], choice: '- Reason: 시안이 모두 정했다.\n- Words: ""' });
  expect(run().status).toBe(1);
  design({ compare: "none", chosen: "" }, { options: [], choice: "- Reason: 시안이 모두 정했다.\n- Words: “이 시안 그대로 만들어 줘”" });
  expect(run()).toMatchObject({ status: 0, out: expect.stringContaining("the person settled the design") });
});

it("does not pass the template as it ships, and passes it once it is filled in", () => {
  const template = readFileSync(join(skills, "pottery-direction/references/design-template.md"), "utf8");
  writeFileSync(join(work, "design.md"), template);
  const { out } = run();
  expect(out).toContain('"## Facts" is empty');
  expect(out).toContain("Options lists 0 of the 5 directions");
  const values: Record<string, string> = Object.fromEntries(five.map((name, i) => [`name-${"abcde"[i]}`, name]));
  values["the name of the one any page like this would have"] = "loaf";
  writeFileSync(join(work, "design.md"), `\uFEFF${template.replace("status: draft", "status: chosen").replace("chosen:\n", "chosen: envelope\n")
    .replace(/<([^<>!\n]+)>/g, (_, key) => values[key] ?? `내용 ${key}`).replace(/\n/g, "\r\n")}`);
  expect(run()).toMatchObject({ status: 0 });
});

it("does not take an option that has only the template's labels for one that says something", () => {
  design();
  images();
  const file = join(work, "design.md");
  writeFileSync(file, readFileSync(file, "utf8").replace("- **alley**: 출발점. Lead: 봉투.", "- **alley**: <starting point>. Lead: <what>. Layout: <where>. Character: <type>."));
  expect(run().out).toContain('option "alley" does not say what it is');
});

it("reads the marks people and agents plausibly write", () => {
  images();
  writeFileSync(join(work, "design.md"), [
    "---", "status: chosen", "compare: screens", 'chosen: "Envelope"', "chosen-by: person", "---", "## Facts:", "* 새벽 4시에 굽는다.", "## Assumptions", "1. 출근 전에 본다.",
    "## Options", "1. **`envelope`** — 순간", "2. **cut-loaf**： 제품", "3. **alley:** 장소", "## Choice", "* **Why:** 새벽에만 있다.", "* Dropped `cut-loaf` — 흔하다.", "* Dropped alley： 늦다.", "* Words: ‘봉투로", "  가자’",
  ].join("\n"));
  expect(run()).toMatchObject({ status: 0, out: expect.stringContaining("envelope, chosen from envelope, cut-loaf, alley.") });
});

it("finds images whose Korean names are stored decomposed, as macOS writes them", () => {
  const korean = ["봉투", "단면", "골목"];
  design({ chosen: "봉투" }, { options: korean, choice: "- Why: 새벽에만 있다.\n- Dropped 단면: 흔하다.\n- Dropped 골목: 늦다." });
  images(korean.map((n) => n.normalize("NFD")));
  expect(run().status).toBe(0);
});

it("asks for a task name and never leaves the work folder", () => {
  expect(run("").out).toContain("Usage");
  expect(run("../../secret").out).toContain("Usage");
});

it("works from the folder it is installed in", () => {
  const installed = join(project, ".claude", "skills");
  for (const name of ["pottery-build", "pottery-immersive"]) cpSync(join(skills, name), join(installed, name), { recursive: true });
  design();
  images();
  expect(run("bakery", join(installed, "pottery-build/scripts/direction.mjs")).out).toContain(" .claude/skills/pottery-immersive/references/looks.md");
});
