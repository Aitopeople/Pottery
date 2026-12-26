import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { countSentences, lintSkills, MAX_WORDS, parseFrontmatter } from "./lint.js";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const commands = { check: ["--format"], find: ["--value", "--kind"], verify: ["--changed"] };

function knowledge(name: string, rules: string[], extra = "") {
  return `---
name: ${name}
description: Use when writing UI in a Pottery project.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# ${name}

> Evidence, not taste.

## Rules

${rules.join("\n")}
${extra}
## Before you finish

| Look for | Fix |
| --- | --- |
| \`-[\` in className | a token from \`pottery find --value\` |
`;
}

function knowledgeKo(rules: string[]) {
  return `# 이름

> 취향이 아니라 근거.

## 규칙

${rules.join("\n")}

## 마치기 전에

| 찾을 것 | 고치는 법 |
| --- | --- |
| className의 \`-[\` | 토큰 |
`;
}

function setup(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "pottery-skills-"));
  dirs.push(dir);
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(join(dir, file, ".."), { recursive: true });
    writeFileSync(join(dir, file), content);
  }
  return dir;
}

const messages = (dir: string) => lintSkills(dir, { commands }).problems.map((p) => `${p.file}: ${p.message}`);

describe("parseFrontmatter", () => {
  it("reads keys, one level of nesting, booleans, numbers and quotes", () => {
    const fm = parseFrontmatter('---\nname: pottery\ndescription: "Use when: quoted"\nuser-invocable: false\nmetadata:\n  pottery-kind: knowledge\n  pottery-info-schema: 1\n---\n# Title\n')!;
    expect(fm.data).toEqual({ name: "pottery", description: "Use when: quoted", "user-invocable": false, metadata: { "pottery-kind": "knowledge", "pottery-info-schema": 1 } });
    expect(fm.body).toBe("# Title\n");
    expect(fm.bodyLine).toBe(9);
  });
});

describe("lintSkills", () => {
  it("passes a well-formed knowledge skill with its Korean copy", () => {
    const rules = ["- **P1** Look a component up before writing one."];
    const dir = setup({ "pottery/SKILL.md": knowledge("pottery", rules), "pottery/SKILL.ko.md": knowledgeKo(rules) });
    expect(messages(dir)).toEqual([]);
    expect(lintSkills(dir, { commands }).skills[0]).toMatchObject({ name: "pottery", kind: "knowledge", rules: [{ id: "P1" }] });
  });

  it("checks the frontmatter", () => {
    const text = knowledge("pottery", ["- **P1** One rule."]).replace("name: pottery", "name: other").replace("Use when writing", "Helps with").replace("user-invocable: false\n", "").replace("  pottery-info-schema: 1\n", "");
    const dir = setup({ "pottery/SKILL.md": text, "pottery/SKILL.ko.md": knowledgeKo(["- **P1** 규칙."]) });
    expect(messages(dir)).toEqual([
      'pottery/SKILL.md: name "other" must equal the folder name "pottery"',
      'pottery/SKILL.md: description must start with "Use when " (it is what decides when the skill loads)',
      "pottery/SKILL.md: metadata.pottery-info-schema must name the `pottery info` schema the skill reads",
      "pottery/SKILL.md: a knowledge skill sets user-invocable: false; agents load it when the description matches",
    ]);
  });

  it("requires the judgment line, the sections in order and the finishing table", () => {
    const text = `---
name: pottery-build
description: Use when building.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Build

Some intro.

## Steps

1. Do it.

## Inputs

- A brief.
`;
    const dir = setup({ "pottery-build/SKILL.md": text, "pottery-build/SKILL.ko.md": "# 빌드\n\n## 단계\n\n## 입력\n" });
    expect(messages(dir)).toEqual([
      'pottery-build/SKILL.md: missing section "## Steps" after "## Inputs"',
      'pottery-build/SKILL.md: missing section "## Done when" after "## Inputs"',
      'pottery-build/SKILL.md: missing section "## Before you finish" after "## Inputs"',
      'pottery-build/SKILL.md: "## Before you finish" needs a two-column table (what to look for | how to fix) with at least one row',
      "pottery-build/SKILL.md: open with one judgment line as a > quote right after the title",
    ]);
  });

  it("keeps each rule in one skill", () => {
    const a = ["- **P1** Use `className` for placement only."];
    const b = ["- **P1** Use className for placement only.", "- **M2** Animate transform and opacity."];
    const dir = setup({
      "pottery/SKILL.md": knowledge("pottery", a),
      "pottery/SKILL.ko.md": knowledgeKo(["- **P1** 배치만."]),
      "pottery-motion/SKILL.md": knowledge("pottery-motion", b),
      "pottery-motion/SKILL.ko.md": knowledgeKo(["- **P1** 배치만.", "- **M2** transform."]),
    });
    expect(messages(dir)).toEqual([
      "pottery-motion/SKILL.md: rule P1 is already defined in pottery",
      "pottery-motion/SKILL.md: rule P1 repeats pottery P1; name that skill instead of restating it",
    ]);
  });

  it("checks that named commands, flags, skills and Drift rules exist", () => {
    const extra = `
Run \`pottery verify --changed\`, then \`pottery verfy\` and \`pottery find --exact x\`. See \`pottery-review\` and \`pottery-motion\`.
Drift \`layout-only-classname\` covers it; Drift \`no-such-rule\` does not exist.

\`\`\`bash
pnpm pottery check --format json
pnpm pottery check --fix
\`\`\`
`;
    const rules = ["- **P1** One rule."];
    const dir = setup({
      "pottery/SKILL.md": knowledge("pottery", rules, extra),
      "pottery/SKILL.ko.md": knowledgeKo(rules),
      "pottery-review/SKILL.md": knowledge("pottery-review", ["- **R1** Another rule."]),
      "pottery-review/SKILL.ko.md": knowledgeKo(["- **R1** 다른 규칙."]),
    });
    expect(messages(dir)).toEqual([
      "pottery/SKILL.md: `pottery verfy` is not a command",
      "pottery/SKILL.md: `pottery find` has no --exact flag",
      "pottery/SKILL.md: skill `pottery-motion` does not exist",
      "pottery/SKILL.md: Drift has no rule `no-such-rule`",
      "pottery/SKILL.md: `pottery check` has no --fix flag",
    ]);
  });

  it("checks that links into the skill's folder point at a file it ships", () => {
    const rules = ["- **P1** One rule."];
    const extra = "\nUse [the template](references/brief-template.md), not [this](references/missing.md) or [that](../other/SKILL.md). [Docs](https://example.com) are fine.\n";
    const dir = setup({
      "pottery/SKILL.md": knowledge("pottery", rules, extra),
      "pottery/SKILL.ko.md": knowledgeKo(rules),
      "pottery/references/brief-template.md": "# Brief",
    });
    expect(messages(dir)).toEqual([
      "pottery/SKILL.md: link references/missing.md points at no file",
      "pottery/SKILL.md: link ../other/SKILL.md leaves the skill's folder; installed skills ship only their own files",
    ]);
  });

  it("finds a lost flag, stale link and empty correction even when both languages have the same counts", () => {
    const english = knowledge("pottery", ["- **P1** Inspect `pottery verify --changed`."]);
    const korean = knowledgeKo(["- **P1** `pottery verify`로 [검사](references/old.md)."]).replace("| 토큰 |", "|  |");
    const dir = setup({ "pottery/SKILL.md": english, "pottery/SKILL.ko.md": korean });
    expect(messages(dir)).toEqual([
      "pottery/SKILL.ko.md: link references/old.md points at no file",
      "pottery/SKILL.ko.md: rule P1 names different commands, flags or skills (verify vs verify --changed)",
      "pottery/SKILL.ko.md: a finishing check needs both a symptom and a fix",
    ]);
  });

  it("allows translated arguments, equivalent flag order and reordered prose", () => {
    const dir = setup({
      "pottery/SKILL.md": knowledge("pottery", ["- **P1** Check `pottery find --value 12 --kind token size`."]),
      "pottery/SKILL.ko.md": knowledgeKo(["- **P1** 크기는 `pottery find --kind token --value 12 크기`로 조회한다."]),
    });
    expect(messages(dir)).toEqual([]);
  });

  it("limits the words in a file and the sentences in a rule, in both languages", () => {
    const rules = ["- **P1** One. Two. Three. Four."];
    const dir = setup({
      "pottery/SKILL.md": knowledge("pottery", rules, `\n${"word ".repeat(MAX_WORDS)}\n`),
      "pottery/SKILL.ko.md": knowledgeKo(["- **P1** 하나다. 둘이다. 셋이다. 넷이다."]),
    });
    expect(messages(dir)).toEqual([
      "pottery/SKILL.ko.md: rule P1 has 4 sentences; the limit is 3",
      expect.stringMatching(/^pottery\/SKILL\.md: \d+ words; the limit is 1000\./),
      "pottery/SKILL.md: rule P1 has 4 sentences; the limit is 3",
    ]);
  });

  it("counts sentences without the dots in code, links and abbreviations", () => {
    expect(countSentences("Use `a.b. c.` and [this](x/y.md). Then `src/lib` (e.g. a table). Done?")).toBe(3);
    expect(countSentences("`pottery.config.ts`에 적는다. 1.5배까지 둔다.")).toBe(2);
    expect(countSentences("No stop at the end")).toBe(1);
  });

  it("asks for an id on every rule, but not on other lists", () => {
    const rules = ["- **P1** One rule.", "- A rule somebody added."];
    const extra = "\n## Other\n\n- An ordinary list.\n";
    const dir = setup({ "pottery/SKILL.md": knowledge("pottery", rules, extra), "pottery/SKILL.ko.md": knowledgeKo(["- **P1** 규칙.", "- 덧붙인 규칙."]).replace("## 마치기", "## 다른 것\n\n- 목록.\n\n## 마치기") });
    expect(messages(dir)).toEqual([
      "pottery/SKILL.ko.md: a rule without an id; number it, or fold it into the rule it belongs to",
      "pottery/SKILL.md: a rule without an id; number it, or fold it into the rule it belongs to",
    ]);
  });

  it("finds a citation of a rule that does not exist or was retired, in references too", () => {
    const rules = ["- **P1** One rule, as P7 says for a T2 layer and `P8`."];
    const dir = setup({
      "retired-rules.json": '{ "P2": "see P1" }',
      "pottery/SKILL.md": knowledge("pottery", rules),
      "pottery/SKILL.ko.md": knowledgeKo(["- **P1** 규칙(P2)."]),
      "pottery/references/more.md": "# More\n\nFrom P1–P9.\n",
    });
    expect(messages(dir)).toEqual([
      "pottery/references/more.md: rule P9 does not exist",
      "pottery/SKILL.ko.md: rule P2 is retired; see P1",
      "pottery/SKILL.md: rule P7 does not exist",
    ]);
  });

  it("does not let a retired id come back", () => {
    const rules = ["- **P2** A new rule."];
    const dir = setup({ "retired-rules.json": '{ "P2": "see P1" }', "pottery/SKILL.md": knowledge("pottery", rules), "pottery/SKILL.ko.md": knowledgeKo(["- **P2** 새 규칙."]) });
    expect(messages(dir)).toEqual(["retired-rules.json: rule P2 is retired but pottery defines it; give the new rule a new number"]);
  });

  it("keeps the Korean copy in step", () => {
    const rules = ["- **P1** One rule.", "- **P2** Another."];
    const dir = setup({ "pottery/SKILL.md": knowledge("pottery", rules), "pottery/SKILL.ko.md": "# 이름\n\n> 근거.\n\n## 규칙\n\n- **P1** 하나.\n" });
    const noKo = setup({ "pottery/SKILL.md": knowledge("pottery", rules) });
    expect(messages(dir)).toEqual([
      "pottery/SKILL.ko.md: 1 sections; SKILL.md has 2",
      "pottery/SKILL.ko.md: rules P1; SKILL.md has P1,P2",
      'pottery/SKILL.ko.md: "## 마치기 전에" has 0 rows; SKILL.md\'s "Before you finish" has 1',
    ]);
    expect(messages(noKo)).toEqual(["pottery/SKILL.ko.md: missing; every skill has a Korean copy for people (agents read SKILL.md)"]);
  });
});
