import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { exampleNames, readProcess, toolCalls } from "./process.mjs";

const PASS = "Direction check passed: a, chosen from a, b, c.";
/** A transcript with one call every ten seconds, each with its result. */
const lines = (...calls) => calls.flatMap(([name, input, result = "ok", failed = false, sub = false], i) => {
  const timestamp = new Date(Date.UTC(2026, 11, 24) + i * 10_000).toISOString();
  return [
    { type: "assistant", timestamp, isSidechain: sub, message: { role: "assistant", content: [{ type: "tool_use", id: `t${i}`, name, input }] } },
    { type: "user", timestamp, message: { role: "user", content: [{ type: "tool_result", tool_use_id: `t${i}`, is_error: failed, content: [{ type: "text", text: result }] }] } },
  ].map((entry) => JSON.stringify(entry));
});
const read = (...calls) => readProcess(lines(...calls), { examples: ["landing-moment", "aurora"] });
const write = (file, content = "x") => ["Write", { file_path: `C:\\work\\shop\\${file.replaceAll("/", "\\")}`, content }];
const bash = (command, ...result) => ["Bash", { command }, ...result];
const record = (body) => write(".pottery/work/bakery/design.md", body);
const views = ["a", "b", "c"].map((name) => write(`src/variants/bakery/${name}.tsx`));
const capture = bash("pnpm pottery verify src/variants/bakery --quick", "1 error", true);
const choose = record("---\nstatus: chosen\ncompare: screens\n---");
const gate = bash("pnpm exec node .claude/skills/pottery-build/scripts/direction.mjs bakery", PASS);
const page = write("src/pages/bakery.tsx");
const looks = ["Read", { file_path: "C:\\work\\shop\\.claude\\skills\\pottery-immersive\\references\\looks.md" }];

describe("the order a run designed in", () => {
  it("is compared first when views, their capture and the choice come before examples and the page", () => {
    expect(read(record("status: draft\ncompare: screens"), ...views, capture, choose, gate, looks, page)).toMatchObject({
      verdict: "first", views: 3, record: 0, captured: 40, chosen: 50, gate: { runs: 1, passed: 60 }, page: 80, openedFirst: [],
    });
  });

  const five = ["bag", "clock", "loaf", "doubt", "map"];
  const directions = (list = five, status = "chosen") => record(`---\nstatus: ${status}\ncompare: directions\n---\n## Options\n${list.map((n) => `- **${n}**: Lead: x. Flow: ${n}.`).join("\n")}`);
  const wordsGate = bash("node s/scripts/direction.mjs bakery", "Direction check passed: bag, chosen from bag, clock, loaf, doubt, map, in words.");
  const round = (number, verdict, judge = "fresh") => write(".pottery/work/bakery/critique.md", `## Round ${number}\n\n- Judge: ${judge}\n- Verdict: ${verdict}\n- Weakest: x\n- Do: y`);
  const shot = ["Read", { file_path: "C:\\work\\shop\\.pottery\\cache\\verify\\x\\baseline.png" }];
  const seen = [...shot, "ok", false, true]; // by the subagent
  const hand = (extra = {}) => ["Agent", { description: "Judge the draft", prompt: "Read critique.md first", ...extra }];
  const draftGate = bash("node s/scripts/direction.mjs bakery --draft", "Draft check passed: refine after 2 rounds.");

  it("is compared first when five directions in words and a choice come before examples and the page", () => {
    expect(read(directions(), wordsGate, looks, page)).toMatchObject({ verdict: "first", directions: 5, chosen: 0, page: 30, expected: { first: false, last: false }, critique: { rounds: [], passed: null, lookedAfter: null } });
    // The template was copied and filled in: only the check's answer tells what was compared.
    expect(read(bash("cp a/design-template.md .pottery/work/bakery/design.md"), wordsGate, page).verdict).toBe("first");
    expect(read(directions(five, "draft"), page, directions()).verdict).toBe("late");
    expect(read(directions(five.slice(0, 3)), page).verdict).toBe("incomplete");
    expect(read(directions(five, "draft"), page).verdict).toBe("incomplete");
  });

  it("says whether the chosen direction is the expected one", () => {
    const passed = (tail) => bash("node s/scripts/direction.mjs bakery", `Direction check passed: bag, chosen from bag, clock, loaf, doubt, map, in words${tail}.`);
    expect(read(directions(), passed("; it is the expected one"), page)).toMatchObject({ verdict: "first", expected: { first: true, last: true } });
    expect(read(directions(), passed("; it is the expected one"), page, passed("")).expected).toEqual({ first: true, last: false });
    expect(read(directions(), bash("node s/scripts/direction.mjs x", "Direction check passed: a, chosen from a, b, in words, as a work screen that joins a product."), page).expected).toBeNull();
    expect(read(directions(), page).expected).toBeNull();
  });

  it("keeps the comparison it saw when the person settles the page later", () => {
    expect(read(directions(), wordsGate, page, record("status: chosen\ncompare: none"))).toMatchObject({ verdict: "first", directions: 5 });
    expect(read(directions(), page, record("status: chosen\ncompare: none"))).toMatchObject({ verdict: "first" });
  });

  it("says who judged the draft, on how many pictures, and what they answered", () => {
    expect(read(directions(), page, shot, hand(), seen, seen, round(1, "change"), page, hand(), round(2, "refine"), draftGate).critique).toEqual({
      rounds: [{ by: "fresh", at: 60, verdict: "change", images: 2 }, { by: "fresh", at: 90, verdict: "refine", images: 0 }], passed: 100, lookedAfter: 0,
    });
    expect(read(directions(), page, hand(), seen, round(1, "refine"), shot, shot).critique.lookedAfter).toBe(2);
    expect(read(directions(), page, hand(), seen, round(1, "change"), shot, hand(), seen, round(1, "refine")).critique.lookedAfter).toBe(0);
    expect(read(directions(), page, shot, round(1, "refine", "self")).critique.rounds).toMatchObject([{ by: "self", images: 1 }]);
    // Pictures the maker opened are not the judge's, and without its calls nothing can be counted.
    expect(read(directions(), page, hand(), shot, round(1, "refine")).critique.rounds).toMatchObject([{ by: "fresh", images: null }]);
  });

  it("asks for a new context in every round", () => {
    expect(read(directions(), page, hand(), seen, round(1, "change"), round(2, "refine")).critique.rounds.map((r) => r.by)).toEqual(["fresh", "unseen"]);
    expect(read(directions(), page, hand(), seen, round(1, "change"), round(2, "refine", "self")).critique.rounds.map((r) => r.by)).toEqual(["fresh", "self"]);
  });

  it.each([
    ["bold labels", write(".pottery/work/bakery/critique.md", "## Round 1\n- **Judge**: self\n- **Verdict**: refine")],
    ["a script's strings", bash("node -e \"fs.appendFileSync('.pottery/work/bakery/critique.md', '## Round 1\\n- Judge: self\\n- Verdict: refine')\"")],
    ["PowerShell", ["PowerShell", { command: "Add-Content .pottery/work/bakery/critique.md @'\n## Round 1\n- Judge: self\n- Verdict: refine\n'@" }]],
  ])("reads a round written with %s", (_, call) => {
    expect(read(directions(), page, call).critique.rounds).toMatchObject([{ by: "self", verdict: "refine" }]);
  });

  it("does not take a choice the check turned down for one", () => {
    const refusal = bash("node s/scripts/direction.mjs bakery", "No direction to build yet", true);
    expect(read(directions(five.slice(0, 3)), refusal, looks, page, directions(), wordsGate)).toMatchObject({ verdict: "late", chosen: 50, directions: 5, page: 30, gate: { runs: 2 } });
    expect(read(directions(five.slice(0, 3)), refusal, directions(), wordsGate, looks, page, draftGate)).toMatchObject({ verdict: "first", gate: { runs: 2 } });
  });

  it.each([
    ["nobody was asked", []],
    ["a fork was asked, which knows the maker's reasons", [hand({ subagent_type: "fork" })]],
    ["a subagent did something else", [["Agent", { description: "Convert the hero", prompt: "Make public/hero.png a webp" }]]],
  ])("does not believe a record that says fresh when %s", (_, asked) => {
    expect(read(directions(), page, ...asked, round(1, "refine")).critique.rounds[0].by).toBe("unseen");
  });

  it("does not take a context asked before the draft for its judge", () => {
    expect(read(directions(), hand(), page, round(1, "refine")).critique.rounds[0].by).toBe("unseen");
  });

  it.each([
    ["the looks", looks, "looks"],
    ["a template list", bash("pnpm pottery find --kind template landing"), "template list"],
    ["the template advice for an idea", bash("pnpm pottery build '새벽 배송 랜딩'"), "template list"],
    ["a template by name", bash("pnpm pottery info landing-moment --json"), "landing-moment"],
    ["a search with no kind", bash("pnpm pottery find 'launch landing page'"), "mixed list"],
    ["the whole folder of looks", bash("cat .claude/skills/pottery-immersive/references/*.md"), "looks and catalog"],
    ["an effect, dry", bash("pottery add button aurora --dry-run"), "aurora"],
    ["the design system's source", ["Glob", { pattern: "../../design-system/recipes/**/*" }], "recipes source"],
  ])("is late when %s opened before the choice", (_, call, name) => {
    expect(read(call, ...views, capture, choose, gate, page)).toMatchObject({ verdict: "late", openedFirst: [{ name, at: 0 }] });
  });

  it("is late when the page was started before the choice", () => {
    expect(read(page, ...views, capture, choose)).toMatchObject({ verdict: "late", page: 0 });
  });

  it.each([
    ["a component search, a token search and a list of file names", bash("pottery find --kind component button; pottery find --value 16px; ls .claude/skills/pottery-immersive/references")],
    ["an installed component", write("src/components/ui/button.tsx")],
    ["the preview's setup", write(".pottery/preview.tsx")],
  ])("does not call it late for %s", (_, call) => {
    expect(read(call, ...views, capture, choose, gate, page).verdict).toBe("first");
  });

  it("tells an option from the page when the project itself sits in a folder named app or src", () => {
    const moved = (file) => ["Write", { file_path: `C:\\src\\app\\${file.replaceAll("/", "\\")}`, content: "x" }];
    expect(read(...["a", "b", "c"].map((n) => moved(`src/variants/bakery/${n}.tsx`)), capture, choose, moved("src/pages/x.tsx"))).toMatchObject({ verdict: "first", page: 50 });
  });

  it("sees a page that was copied into place", () => {
    expect(read(bash("cp src/variants/bakery/a.tsx src/pages/bakery.tsx"), ...views, capture, choose)).toMatchObject({ verdict: "late", page: 0 });
  });

  it("takes a verify that names no files, and a check that passed on the pictures, for a capture", () => {
    expect(read(...views, bash("pottery verify --quick", "", true), choose, page).verdict).toBe("first");
    expect(read(...views, choose, gate, page).verdict).toBe("first");
    expect(read(...views, bash("pottery verify --quick --plan"), choose, page).verdict).toBe("incomplete");
    expect(read(...views, choose, bash("node s/scripts/direction.mjs bakery", "Direction check passed: a, chosen from a, b, in words, as a work screen that joins a product."), page).verdict).toBe("incomplete");
  });

  it("keeps what one command wrote although its verify found errors", () => {
    const all = ["a", "b", "c"].map((n) => `cat > src/variants/bakery/${n}.tsx <<'E'\nx\nE`).join("\n");
    expect(read(bash(`${all}\npottery verify src/variants/bakery --quick`, "1 error", true), choose, page)).toMatchObject({ verdict: "first", views: 3 });
  });

  it("does not count a shared frame as the third option", () => {
    expect(read(...views.slice(0, 2), write("src/variants/bakery/frame.tsx"), capture, record("status: chosen\ncompare: screens\n- **a**: x\n- **b**: y"), page).verdict).toBe("incomplete");
  });

  it("is none for a run that goes straight to the page, whatever it opened", () => {
    expect(read(looks, page, bash("cat src/variants/other/a.tsx 2>/dev/null"), bash("pnpm pottery info button --json"))).toMatchObject({ verdict: "none", views: 0, openedFirst: [{ name: "looks", at: 0 }] });
  });

  it.each([
    ["two views", [...views.slice(1), capture, choose]],
    ["no capture", [...views, choose]],
    ["a capture after the choice", [...views, choose, capture]],
    ["no choice", [...views, capture, page]],
    ["a direction check that did not pass", [...views, capture, bash("node x/scripts/direction.mjs bakery", "No direction to build yet", true)]],
    ["a view that was not written", [["Write", { file_path: "src/variants/bakery/a.tsx" }, "denied", true], ...views.slice(1), capture, choose]],
  ])("is incomplete with %s", (_, calls) => {
    expect(read(...calls).verdict).toBe("incomplete");
  });

  it("tells a comparison in words and one the person settled apart", () => {
    expect(read(record("status: chosen\ncompare: layouts"), page).verdict).toBe("words");
    expect(read(record("status: chosen\ncompare: none"), page).verdict).toBe("settled");
  });

  it("sees views and records written from the shell", () => {
    const shell = ["a", "b", "c"].map((name) => bash(`cat > src/variants/bakery/${name}.tsx <<'E'\nx\nE`));
    expect(read(...shell, capture, bash("cat > .pottery/work/bakery/design.md <<'E'\n---\nstatus: chosen\ncompare: screens\n---\nE"), page).verdict).toBe("first");
  });

  it("counts a call once although later requests repeat it without a time, and skips a cut line", () => {
    const one = lines(looks);
    const copy = JSON.stringify({ type: "api-request-blob", message: JSON.parse(one[0]).message });
    expect(toolCalls([copy, ...one, copy, '{"tool_use'])).toHaveLength(1);
  });

  it("knows the templates, effects and recipes of this design system", () => {
    expect(exampleNames()).toEqual(expect.arrayContaining(["landing-moment", "aurora", "scroll-scene"]));
  });

  it("prints no words of the transcript", () => {
    const dir = mkdtempSync(join(tmpdir(), "process-"));
    try {
      mkdirSync(join(dir, "projects"));
      writeFileSync(join(dir, "projects", "run.jsonl"), lines(bash("echo secret-token > src/pages/x.tsx", "secret-result"), looks).join("\n"));
      for (const extra of [["--lang", "ko"], ["--json"]]) {
        const { stdout, status } = spawnSync(process.execPath, [resolve(import.meta.dirname, "process.mjs"), dir, ...extra], { encoding: "utf8" });
        expect(status).toBe(0);
        expect(stdout).toContain(extra[0] === "--json" ? '"verdict": "none"' : "초안 평가: 없음");
        expect(stdout).not.toMatch(/secret/);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
