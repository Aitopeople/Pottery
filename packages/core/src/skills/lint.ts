import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RECOMMENDED } from "../drift/rules.js";

/**
 * Format checks for Pottery's agent skills (`skills/<name>/SKILL.md`, with `SKILL.ko.md` next to it).
 * The conventions come from how the skills are meant to work together:
 *
 * - A skill is knowledge (rules an agent applies while working) or a procedure (inputs, steps, an end).
 * - It opens with one judgment line, and ends with "Before you finish": what to search the code for,
 *   and how to fix it. That is the check an agent runs on its own work.
 * - Each rule has an id and lives in exactly one skill; other skills name the skill instead of
 *   restating the rule, so the rules cannot drift apart.
 * - Commands, Drift rules, rule ids and other skills a skill names must exist, so a CLI change that
 *   renames a flag fails the test instead of leaving the skill pointing at nothing.
 * - A skill stays short enough to be followed: a word limit per file, three sentences per rule, and an
 *   id on every rule. Something new has to replace something, not pile up on it.
 * - The id of a deleted rule is retired in `retired-rules.json` next to the skills and never used again:
 *   a note that cites it must not come to mean another rule.
 */

export type SkillKind = "knowledge" | "procedure";

export interface SkillDoc {
  name: string;
  dir: string;
  kind?: SkillKind;
  description?: string;
  frontmatter: Record<string, unknown>;
  rules: { id: string; text: string; line: number }[];
}

export interface SkillProblem {
  file: string;
  line: number;
  message: string;
}

export interface LintOptions {
  /** CLI commands and the long flags each takes, e.g. `{ verify: ["--changed", "--base"] }`. */
  commands: Record<string, string[]>;
  /** Drift rule ids skills may name. Default: every rule Drift has. */
  driftRules?: readonly string[];
}

/** Sections each kind must have, in this order (other sections may sit between them). */
export const REQUIRED_SECTIONS: Record<SkillKind, string[]> = {
  knowledge: ["Rules", "Before you finish"],
  procedure: ["Inputs", "Steps", "Done when", "Before you finish"],
};

/** The line limit Claude Code suggests for a SKILL.md; detail beyond it belongs in a references file. */
export const MAX_LINES = 500;
/** Words in one SKILL.md, frontmatter included. Several skills load for one task, and each is read in full. */
export const MAX_WORDS = 1000;
/** Sentences in one rule. A rule that needs more is two rules, or a rule and a reference file. */
export const MAX_RULE_SENTENCES = 3;
/** Ids of deleted rules, next to the skill folders: `{ "I0": "D1" }`, the value saying where the rule went. */
export const RETIRED_FILE = "retired-rules.json";
const NAME = /^pottery(-[a-z0-9]+)*$/;
const RULE_ID = /^[A-Z]{1,2}\d{1,2}$/;
const GLOBAL_FLAGS = ["--lang", "--help", "--version", "-h", "-v"];
/** Pottery words shaped like a skill name that are not skills: Drift's ignore comment, the spec rules fence. */
const NOT_SKILLS = new Set(["pottery-ignore", "pottery-rules"]);

/** The small YAML subset skill frontmatter uses: `key: value`, and one level of nested keys. */
export function parseFrontmatter(text: string): { data: Record<string, unknown>; body: string; bodyLine: number } | undefined {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== "---") return undefined;
  const end = lines.indexOf("---", 1);
  if (end < 0) return undefined;
  const data: Record<string, unknown> = {};
  let parent: Record<string, unknown> | undefined;
  const value = (raw: string): unknown => {
    const v = raw.trim();
    if (v === "true" || v === "false") return v === "true";
    if (/^-?\d+$/.test(v)) return Number(v);
    if (/^".*"$/.test(v)) return JSON.parse(v);
    if (/^'.*'$/.test(v)) return v.slice(1, -1).replace(/''/g, "'");
    return v;
  };
  for (const line of lines.slice(1, end)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const nested = /^\s+([\w-]+):\s*(.*)$/.exec(line);
    if (nested && parent) {
      parent[nested[1]] = value(nested[2]);
      continue;
    }
    const top = /^([\w-]+):\s*(.*)$/.exec(line);
    if (!top) continue;
    if (top[2].trim() === "") {
      parent = {};
      data[top[1]] = parent;
    } else {
      parent = undefined;
      data[top[1]] = value(top[2]);
    }
  }
  return { data, body: lines.slice(end + 1).join("\n"), bodyLine: end + 2 };
}

interface Parsed {
  headings: { level: number; text: string; line: number }[];
  rules: { id: string; text: string; line: number }[];
  /** Bullets in the rules section with no id. */
  unnumbered: number[];
  /** Rows of the "Before you finish" table, header excluded. */
  finishRows: number;
  finishChecks: { cells: string[]; line: number }[];
  finishHeader?: string[];
  /** Inline code and fenced shell lines, with their line numbers. */
  code: { text: string; line: number }[];
  /** First non-empty line after the H1. */
  afterTitle?: { text: string; line: number };
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[`*_.,:;()"'’]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function parseBody(body: string, firstLine: number, finishHeading: string, rulesHeading: string): Parsed {
  const lines = body.split(/\r?\n/);
  const parsed: Parsed = { headings: [], rules: [], unnumbered: [], finishRows: 0, finishChecks: [], code: [] };
  let fence = false;
  let inFinish = false;
  let inRules = false;
  let tableRow = 0;
  let sawTitle = false;
  lines.forEach((line, i) => {
    const n = firstLine + i;
    if (/^```/.test(line)) {
      fence = !fence;
      return;
    }
    if (fence) {
      const cmd = /^\s*(?:\$\s*)?(?:pnpm |npx |yarn |bunx )?(pottery\s.*)$/.exec(line);
      if (cmd) parsed.code.push({ text: cmd[1].trim(), line: n });
      return;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      parsed.headings.push({ level: heading[1].length, text: heading[2].trim(), line: n });
      if (heading[1].length === 1) sawTitle = true;
      if (heading[1].length <= 2) {
        inFinish = heading[1].length === 2 && heading[2].trim() === finishHeading;
        inRules = heading[1].length === 2 && heading[2].trim() === rulesHeading;
        tableRow = 0;
      }
      return;
    }
    if (sawTitle && !parsed.afterTitle && line.trim()) parsed.afterTitle = { text: line.trim(), line: n };
    const rule = /^\s*[-*]\s+\*\*([A-Z]{1,2}\d{1,2})\*\*\s*(.*)$/.exec(line);
    if (rule) parsed.rules.push({ id: rule[1], text: rule[2], line: n });
    else if (inRules && /^[-*]\s/.test(line)) parsed.unnumbered.push(n);
    if (inFinish && /^\s*\|/.test(line)) {
      const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (tableRow === 0) parsed.finishHeader = cells;
      else if (!cells.every((c) => /^:?-+:?$/.test(c))) {
        parsed.finishRows++;
        parsed.finishChecks.push({ cells, line: n });
      }
      tableRow++;
    }
    for (const m of line.matchAll(/`([^`]+)`/g)) parsed.code.push({ text: m[1], line: n });
  });
  return parsed;
}

/** Sentences in a rule, English or Korean. Code spans and links do not end one. */
export function countSentences(text: string): number {
  const plain = text.replace(/`[^`]*`/g, "x").replace(/\]\([^)]*\)/g, "]").replace(/\b(?:e\.g|i\.e|etc|vs)\./gi, "x");
  return plain.split(/[.?!](?=[)"'”’*]*(?:\s|$))/).filter((part) => /[\p{L}\p{N}]/u.test(part)).length;
}

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Rule ids a text cites, code spans aside: `P9`, `ST6`, the ends of `P9–P10`. */
function citedRules(text: string): { id: string; line: number }[] {
  return text.split(/\r?\n/).flatMap((line, i) =>
    [...line.replace(/`[^`]*`/g, "").matchAll(/(?<![\w#-])([A-Z]{1,2}\d{1,2})(?![\w])/g)].map((m) => ({ id: m[1], line: i + 1 })));
}

/** Compare executable advice within a rule, allowing translated values and reordered flags. */
function ruleCalls(text: string): string {
  const calls = new Set<string>();
  for (const [, code] of text.matchAll(/\x60(pottery[^\x60\n]*)\x60/g)) {
    const command = /^pottery\s+([a-z][\w-]*)(.*)$/.exec(code);
    if (command) calls.add([command[1], ...(command[2].match(/(?<=\s|^)--?[a-z][\w-]*/g) ?? []).sort()].join(" "));
    else if (NAME.test(code)) calls.add(code);
  }
  return [...calls].sort().join(", ");
}

/** Read every skill folder under `dir` (a folder holding `SKILL.md`). */
export function readSkillDirs(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "SKILL.md")))
    .map((e) => e.name)
    .sort();
}

export function lintSkills(dir: string, options: LintOptions): { skills: SkillDoc[]; problems: SkillProblem[] } {
  const problems: SkillProblem[] = [];
  const skills: SkillDoc[] = [];
  const parsedEn = new Map<string, Parsed>();
  const names = readSkillDirs(dir);
  const report = (file: string, line: number, message: string) => problems.push({ file, line, message });

  for (const name of names) {
    const file = `${name}/SKILL.md`;
    const text = readFileSync(join(dir, file), "utf8");
    const fm = parseFrontmatter(text);
    if (!fm) {
      report(file, 1, "missing frontmatter (--- name, description, metadata ---)");
      continue;
    }
    const words = countWords(text);
    if (words > MAX_WORDS) report(file, 1, `${words} words; the limit is ${MAX_WORDS}. Shorten or drop a rule, or move a rarely used procedure to a references file`);
    const lineCount = text.split(/\r?\n/).length;
    if (lineCount > MAX_LINES) report(file, MAX_LINES, `${lineCount} lines; keep SKILL.md under ${MAX_LINES} and move detail to a references file`);
    const meta = (fm.data.metadata ?? {}) as Record<string, unknown>;
    const kind = meta["pottery-kind"] as SkillKind | undefined;
    const description = typeof fm.data.description === "string" ? fm.data.description : undefined;
    if (fm.data.name !== name) report(file, 2, `name "${String(fm.data.name)}" must equal the folder name "${name}"`);
    if (!NAME.test(name)) report(file, 2, `name must be pottery or pottery-<word>: ${name}`);
    if (!description) report(file, 2, "description is missing");
    else {
      if (!/^Use when /.test(description)) report(file, 2, 'description must start with "Use when " (it is what decides when the skill loads)');
      if (description.length > 1024) report(file, 2, `description is ${description.length} characters; the limit is 1024`);
    }
    if (kind !== "knowledge" && kind !== "procedure") report(file, 2, "metadata.pottery-kind must be knowledge or procedure");
    if (typeof meta["pottery-info-schema"] !== "number") report(file, 2, "metadata.pottery-info-schema must name the `pottery info` schema the skill reads");
    if (kind === "knowledge" && fm.data["user-invocable"] !== false) report(file, 2, "a knowledge skill sets user-invocable: false; agents load it when the description matches");

    const parsed = parseBody(fm.body, fm.bodyLine, "Before you finish", "Rules");
    parsedEn.set(name, parsed);
    const h1 = parsed.headings.filter((h) => h.level === 1);
    if (h1.length !== 1) report(file, fm.bodyLine, "exactly one # title");
    if (!parsed.afterTitle?.text.startsWith(">")) report(file, parsed.afterTitle?.line ?? fm.bodyLine, "open with one judgment line as a > quote right after the title");

    if (kind) {
      const h2 = parsed.headings.filter((h) => h.level === 2).map((h) => h.text);
      let at = -1;
      for (const section of REQUIRED_SECTIONS[kind]) {
        const index = h2.indexOf(section, at + 1);
        if (index < 0) report(file, fm.bodyLine, `missing section "## ${section}"${at >= 0 ? ` after "## ${h2[at]}"` : ""}`);
        else at = index;
      }
    }
    if (!parsed.finishHeader || parsed.finishHeader.length !== 2 || parsed.finishRows === 0) {
      report(file, fm.bodyLine, '"## Before you finish" needs a two-column table (what to look for | how to fix) with at least one row');
    }
    for (const rule of parsed.rules) if (!RULE_ID.test(rule.id)) report(file, rule.line, `rule id ${rule.id}: use one or two capitals and a number`);
    skills.push({ name, dir: join(dir, name), kind, description, frontmatter: fm.data, rules: parsed.rules });
  }

  // Each rule lives in one skill: ids are unique, and the same rule text is not written twice.
  const ids = new Map<string, string>();
  const texts = new Map<string, string>();
  for (const skill of skills) {
    for (const rule of skill.rules) {
      const file = `${skill.name}/SKILL.md`;
      const owner = ids.get(rule.id);
      if (owner) report(file, rule.line, `rule ${rule.id} is already defined in ${owner}`);
      else ids.set(rule.id, skill.name);
      const key = normalize(rule.text);
      const twin = texts.get(key);
      if (twin) report(file, rule.line, `rule ${rule.id} repeats ${twin}; name that skill instead of restating it`);
      else texts.set(key, `${skill.name} ${rule.id}`);
    }
  }

  // Everything a skill names must exist.
  const known = new Set(names);
  const drift = new Set<string>(options.driftRules ?? Object.keys(RECOMMENDED));
  // A retired id is a rule that was deleted: not defined again, not cited.
  const retiredPath = join(dir, RETIRED_FILE);
  const retired = existsSync(retiredPath) ? (JSON.parse(readFileSync(retiredPath, "utf8")) as Record<string, string>) : {};
  for (const id of Object.keys(retired)) if (ids.has(id)) report(RETIRED_FILE, 1, `rule ${id} is retired but ${ids.get(id)} defines it; give the new rule a new number`);
  const prefixes = new Set([...ids.keys(), ...Object.keys(retired)].map((id) => id.replace(/\d+$/, "")));
  const checkCited = (file: string, source: string) => {
    for (const { id, line } of citedRules(source)) {
      if (ids.has(id) || !prefixes.has(id.replace(/\d+$/, ""))) continue;
      report(file, line, retired[id] ? `rule ${id} is retired; ${retired[id]}` : `rule ${id} does not exist`);
    }
  };
  const checkBody = (skill: SkillDoc, file: string, parsed: Parsed, source: string) => {
    const body = source.split(/\r?\n/);
    for (const { cells, line } of parsed.finishChecks) {
      if (cells.length !== 2 || cells.some(cell => !cell.trim())) report(file, line, "a finishing check needs both a symptom and a fix");
    }
    for (const rule of parsed.rules) {
      if (!rule.text.trim()) report(file, rule.line, `rule ${rule.id} is empty`);
      const sentences = countSentences(rule.text);
      if (sentences > MAX_RULE_SENTENCES) report(file, rule.line, `rule ${rule.id} has ${sentences} sentences; the limit is ${MAX_RULE_SENTENCES}`);
    }
    for (const line of parsed.unnumbered) report(file, line, "a rule without an id; number it, or fold it into the rule it belongs to");
    checkCited(file, source);
    for (const { text, line } of parsed.code) {
      const command = /^pottery\s+([a-z][\w-]*)(.*)$/.exec(text);
      if (command) {
        const flags = options.commands[command[1]];
        if (!flags) report(file, line, `\`pottery ${command[1]}\` is not a command`);
        else for (const flag of command[2].match(/(?<=\s|^)--?[a-z][\w-]*/g) ?? []) if (!flags.includes(flag) && !GLOBAL_FLAGS.includes(flag)) report(file, line, `\`pottery ${command[1]}\` has no ${flag} flag`);
        continue;
      }
      if (/^pottery(-[a-z0-9]+)+$/.test(text) && !known.has(text) && !NOT_SKILLS.has(text)) report(file, line, `skill \`${text}\` does not exist`);
    }
    body.forEach((l, i) => {
      for (const m of l.matchAll(/Drift `([a-z][a-z-]*)`/g)) if (!drift.has(m[1])) report(file, i + 1, `Drift has no rule \`${m[1]}\``);
      // Links into the skill's own folder (references/, templates) must point at a file that ships with it.
      for (const m of l.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
        const target = m[1];
        if (/^[a-z]+:/i.test(target) || target.startsWith("/")) continue;
        if (target.startsWith("..")) report(file, i + 1, `link ${target} leaves the skill's folder; installed skills ship only their own files`);
        else if (!existsSync(join(dir, skill.name, target))) report(file, i + 1, `link ${target} points at no file`);
      }
    });
  };
  for (const skill of skills) {
    const file = `${skill.name}/SKILL.md`;
    checkBody(skill, file, parsedEn.get(skill.name)!, readFileSync(join(dir, file), "utf8"));
    const references = join(dir, skill.name, "references");
    if (existsSync(references)) for (const name of readdirSync(references).filter((f) => f.endsWith(".md")).sort()) {
      checkCited(`${skill.name}/references/${name}`, readFileSync(join(references, name), "utf8"));
    }
  }

  // The Korean file mirrors the English one: same sections, the same rules, the same checks.
  for (const skill of skills) {
    const ko = join(dir, skill.name, "SKILL.ko.md");
    const file = `${skill.name}/SKILL.ko.md`;
    if (!existsSync(ko)) {
      report(file, 1, "missing; every skill has a Korean copy for people (agents read SKILL.md)");
      continue;
    }
    const en = parsedEn.get(skill.name)!;
    const text = readFileSync(ko, "utf8");
    const fm = parseFrontmatter(text);
    const parsed = parseBody(fm?.body ?? text, fm?.bodyLine ?? 1, "마치기 전에", "규칙");
    checkBody(skill, file, parsed, text);
    const count = (p: Parsed) => p.headings.filter((h) => h.level === 2).length;
    if (count(parsed) !== count(en)) report(file, 1, `${count(parsed)} sections; SKILL.md has ${count(en)}`);
    const enIds = en.rules.map((r) => r.id).join(",");
    const koIds = parsed.rules.map((r) => r.id).join(",");
    if (enIds !== koIds) report(file, 1, `rules ${koIds || "none"}; SKILL.md has ${enIds || "none"}`);
    else for (const [index, rule] of parsed.rules.entries()) {
      const expected = ruleCalls(en.rules[index].text);
      const actual = ruleCalls(rule.text);
      if (expected !== actual) report(file, rule.line, `rule ${rule.id} names different commands, flags or skills (${actual || "none"} vs ${expected || "none"})`);
    }
    if (parsed.finishRows !== en.finishRows) report(file, 1, `"## 마치기 전에" has ${parsed.finishRows} rows; SKILL.md's "Before you finish" has ${en.finishRows}`);
  }

  problems.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return { skills, problems };
}
