import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readJson } from "../util.js";
import { APP_TEMPLATE_NAME, normalizeNotFor, readTemplateDirs, TEMPLATE_FILE_TYPES, TEMPLATE_PART_ROLES, TEMPLATE_SURFACES, type TemplateSource } from "./source.js";

/**
 * Format checks for page templates (`design-system/templates/<name>/`), in the manner of the skill
 * checks (skills/lint.ts). The contract is design-system/templates/README.md:
 *
 * - template.md has the sections of the contract, in its order: the title and the question line, then
 *   Use when, Not for, Frame, Parts, Context, Composition, States. Every "Not for" says what to start from
 *   instead, so a request the template does not fit always has a way out; `meta.template.notFor` says it
 *   too, as `{ when, instead }`.
 * - The Parts table and `meta.template.parts` agree, and each part has its file; every state in the
 *   States table is a story the page ships.
 * - The example domain lives in content.ts (installed with the page), the Context table and
 *   `meta.template.context` name the same fields of it, and `meta.template.sampleTerms` lists the example's
 *   words in English and Korean so the evals can count the ones left behind.
 * - template.ko.md has the same sections and the same number of rows in every table, and names the same
 *   parts and stories (they are code, not prose).
 */

export interface TemplateProblem {
  /** `<template>/<file>`. */
  file: string;
  line: number;
  message: string;
}

/** The `##` sections of template.md, in order. */
export const TEMPLATE_SECTIONS = ["Use when", "Not for", "Frame", "Parts", "Context", "Composition", "States"] as const;
/** Header of the Parts table; the Korean copy translates it. */
export const PARTS_HEADER = ["Part", "Required, optional or example", "What it shows", "Why"];
export const STATES_HEADER = ["State", "Story"];
export const CONTEXT_HEADER = ["Context", "content.ts", "Example here", "Required"];
/** The Required cell of the Context table, in either copy. */
const REQUIRED_CELL: Record<string, boolean> = { yes: true, no: false, required: true, optional: false, "예": true, "아니요": false, "아니오": false, "필수": true, "선택": false };
/** The field of content.ts a Context row names: its first code span, without a `content.` prefix. */
const contentKey = (cell: string) => codeName(cell).replace(/^content\./, "");

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const PART = /^[A-Z][A-Za-z0-9]*$/;
const HANGUL = /[가-힣]/;

interface Section {
  title: string;
  line: number;
  bullets: { text: string; line: number }[];
  /** Tables in the section: header cells and body rows (the `---` row left out). */
  tables: { header: string[]; rows: { cells: string[]; line: number }[]; line: number }[];
  /** Non-empty lines that are not bullets or table rows. */
  text: string[];
}

interface ParsedDoc {
  titles: { text: string; line: number }[];
  question?: { text: string; line: number; followedByText: boolean };
  sections: Section[];
}

const cellsOf = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());
/** A part or story name in a cell: the first `code` span (`` `ListError` (from `list-page`) ``), else the first word. */
const codeName = (cell: string) => (/`([^`]+)`/.exec(cell)?.[1] ?? cell.split(/\s+/)[0] ?? "").trim();

function parseTemplateDoc(text: string): ParsedDoc {
  const doc: ParsedDoc = { titles: [], sections: [] };
  const lines = text.split(/\r?\n/);
  let fence = false;
  let current: Section | undefined;
  let table: Section["tables"][number] | undefined;
  let questionOpen = false;
  lines.forEach((raw, i) => {
    const n = i + 1;
    const line = raw.trimEnd();
    if (/^```/.test(line.trim())) {
      fence = !fence;
      return;
    }
    if (fence) {
      current?.text.push(line);
      return;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      questionOpen = false;
      table = undefined;
      if (heading[1].length === 1) doc.titles.push({ text: heading[2].trim(), line: n });
      if (heading[1].length === 2) {
        current = { title: heading[2].trim(), line: n, bullets: [], tables: [], text: [] };
        doc.sections.push(current);
      }
      return;
    }
    if (!line.trim()) {
      questionOpen = false;
      table = undefined;
      return;
    }
    if (!current) {
      if (doc.titles.length && !doc.question) {
        doc.question = { text: line.trim().replace(/^>\s*/, ""), line: n, followedByText: false };
        questionOpen = true;
      } else if (questionOpen && doc.question) doc.question.followedByText = true;
      return;
    }
    if (/^\s*\|/.test(line)) {
      const cells = cellsOf(line);
      if (!table) {
        table = { header: cells, rows: [], line: n };
        current.tables.push(table);
      } else if (!cells.every((c) => /^:?-+:?$/.test(c))) table.rows.push({ cells, line: n });
      return;
    }
    table = undefined;
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    if (bullet) current.bullets.push({ text: bullet[1], line: n });
    else current.text.push(line.trim());
  });
  return doc;
}

/** Story exports of page.stories.tsx: `export const Name =` and `export { Name }` forms. */
function storyExports(file: string): Set<string> {
  if (!existsSync(file)) return new Set();
  const code = readFileSync(file, "utf8");
  const names = new Set<string>();
  for (const m of code.matchAll(/^export\s+(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  for (const m of code.matchAll(/^export\s*\{([^}]*)\}/gm)) for (const part of m[1].split(",")) names.add(part.split(/\s+as\s+/).pop()!.trim());
  names.delete("default");
  return names;
}

export function lintTemplates(templatesDir: string): { templates: string[]; problems: TemplateProblem[] } {
  const problems: TemplateProblem[] = [];
  const names = readTemplateDirs(templatesDir);
  const known = new Set(names);
  const report = (file: string, line: number, message: string) => problems.push({ file, line, message });

  for (const name of names) {
    const dir = join(templatesDir, name);
    const itemFile = `${name}/registry-item.json`;
    let src: TemplateSource;
    try {
      src = readJson<TemplateSource>(join(dir, "registry-item.json"));
    } catch (error) {
      report(itemFile, 1, error instanceof Error ? error.message : String(error));
      continue;
    }

    // registry-item.json
    if (src.name !== name) report(itemFile, 1, `name "${src.name}" must equal the folder name "${name}"`);
    if (!NAME.test(name)) report(itemFile, 1, `template names are kebab-case and say the page's job: ${name}`);
    for (const f of src.files ?? []) {
      if (!TEMPLATE_FILE_TYPES.includes(f.type)) report(itemFile, 1, `${f.path}: type must be one of ${TEMPLATE_FILE_TYPES.join(", ")}`);
      if (!existsSync(join(dir, f.path))) report(itemFile, 1, `${f.path} does not exist`);
    }
    const pages = (src.files ?? []).filter((f) => f.type === "registry:page");
    if (pages.length !== 1) report(itemFile, 1, `needs exactly one registry:page file (page.tsx); it has ${pages.length}`);
    const meta = src.meta?.template;
    if (!meta) {
      report(itemFile, 1, "meta.template is missing (question, keywords, notFor, parts, context, sampleTerms)");
      continue;
    }
    if (!meta.question?.trim()) report(itemFile, 1, "meta.template.question is empty: the question the page answers is what picks it");
    const keywords = meta.keywords ?? [];
    if (!keywords.some((k) => !HANGUL.test(k)) || !keywords.some((k) => HANGUL.test(k))) report(itemFile, 1, "meta.template.keywords needs English and Korean words");
    if (!meta.notFor?.length) report(itemFile, 1, "meta.template.notFor is empty: every template says when not to use it");
    const insteads = new Set<string>();
    for (const entry of meta.notFor ?? []) {
      const { when, instead } = normalizeNotFor(entry);
      if (typeof entry === "string") {
        report(itemFile, 1, `meta.template.notFor "${entry}": write it as { "when", "instead" } with the template (or page-shell) to start from instead`);
        continue;
      }
      if (!when.trim()) report(itemFile, 1, "meta.template.notFor: an entry has no when");
      if (!instead) report(itemFile, 1, `meta.template.notFor "${when}": instead is missing (another template's name, or page-shell)`);
      else if (!NAME.test(instead) || instead === name) report(itemFile, 1, `meta.template.notFor "${when}": instead must be another template's name or page-shell, not ${instead}`);
      else insteads.add(instead);
    }
    // What the request has to say (the Context table repeats it) and the example's words.
    const context = meta.context ?? [];
    if (!context.length) report(itemFile, 1, "meta.template.context is empty: say what the page needs to know from the request, keyed by the field of content.ts it fills");
    const contextKeys = new Set<string>();
    for (const c of context) {
      if (!c.key?.trim()) {
        report(itemFile, 1, "meta.template.context: an entry has no key");
        continue;
      }
      if (contextKeys.has(c.key)) report(itemFile, 1, `meta.template.context: ${c.key} is listed twice`);
      contextKeys.add(c.key);
      if (typeof c.required !== "boolean") report(itemFile, 1, `meta.template.context ${c.key}: required must be true or false`);
      if (!c.en?.trim() || !c.ko?.trim()) report(itemFile, 1, `meta.template.context ${c.key}: needs en and ko`);
    }
    const sampleTerms = meta.sampleTerms ?? [];
    if (!sampleTerms.length) report(itemFile, 1, "meta.template.sampleTerms is empty: list the example domain's words, so the evals can count the ones left in another domain's page");
    else if (!sampleTerms.some((k) => !HANGUL.test(k)) || !sampleTerms.some((k) => HANGUL.test(k))) report(itemFile, 1, "meta.template.sampleTerms needs English and Korean words");
    // Where Drift's scene-in-app reads the page as an app screen or a presenting page.
    if (meta.surface !== undefined && !TEMPLATE_SURFACES.includes(meta.surface)) {
      report(itemFile, 1, `meta.template.surface must be "app" or "marketing", not ${JSON.stringify(meta.surface)}`);
    } else if (meta.surface === undefined && !APP_TEMPLATE_NAME.test(name)) {
      report(itemFile, 1, `meta.template.surface is missing: the name ${name} does not say whether a page built from it is a screen people work in ("app") or one that presents ("marketing"), and Drift's scene-in-app reads it from here`);
    }
    // content.ts: the only file that knows the example domain, installed with the page.
    const contentFile = join(dir, "content.ts");
    if (!existsSync(contentFile)) report(`${name}/content.ts`, 1, "missing; the example domain (entity, fields, states, actions, sample rows) lives here");
    else {
      if (!(src.files ?? []).some((f) => f.path === "content.ts")) report(itemFile, 1, "content.ts is not in files: the page imports it, so it installs with the page");
      const code = readFileSync(contentFile, "utf8");
      for (const key of contextKeys) if (!new RegExp(`(^|[\\s{,])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\??\\s*:`, "m").test(code)) report(`${name}/content.ts`, 1, `context ${key} is not a field of content.ts`);
    }
    const parts = meta.parts ?? {};
    if (!Object.keys(parts).length) report(itemFile, 1, "meta.template.parts is empty");
    for (const [part, role] of Object.entries(parts)) {
      if (!PART.test(part)) report(itemFile, 1, `part ${part}: part names are PascalCase`);
      if (!TEMPLATE_PART_ROLES.includes(role)) report(itemFile, 1, `part ${part}: role must be ${TEMPLATE_PART_ROLES.join(", ")}, not ${String(role)}`);
      // Its own parts/<Part>.tsx, or one shared from another template by path (../<template>/parts/<Part>.tsx).
      const file = (src.files ?? []).find((f) => f.type === "registry:component" && (f.path === `parts/${part}.tsx` || new RegExp(`^\\.\\./[a-z0-9-]+/parts/${part}\\.tsx$`).test(f.path)));
      if (!file) report(itemFile, 1, `part ${part} has no parts/${part}.tsx file of type registry:component`);
    }

    // template.md
    const mdFile = `${name}/template.md`;
    if (!existsSync(join(dir, "template.md"))) {
      report(mdFile, 1, "missing; it is the spec agents read");
      continue;
    }
    const en = parseTemplateDoc(readFileSync(join(dir, "template.md"), "utf8"));
    checkTitle(en, mdFile, report);
    const h2 = en.sections.map((s) => s.title);
    if (h2.join("\n") !== TEMPLATE_SECTIONS.join("\n")) {
      report(mdFile, en.sections[0]?.line ?? 1, `sections must be ${TEMPLATE_SECTIONS.map((s) => `"## ${s}"`).join(", ")} in this order; found ${h2.map((s) => `"## ${s}"`).join(", ") || "none"}`);
    }
    const section = (title: string) => en.sections.find((s) => s.title === title);
    const useWhen = section("Use when");
    if (useWhen && !useWhen.bullets.length) report(mdFile, useWhen.line, '"## Use when" lists the requests it fits as bullets');
    const notFor = section("Not for");
    if (notFor) {
      // Bullets, or a table of request and what to start from instead.
      const entries = [...notFor.bullets, ...notFor.tables.flatMap((t) => t.rows.map((r) => ({ text: r.cells.join(" | "), line: r.line })))];
      if (!entries.length) report(mdFile, notFor.line, '"## Not for" lists the requests it does not fit, as bullets or a table');
      for (const b of entries) {
        // A template of this design system, or one registry-item.json names as `instead` (a later batch's).
        const instead = /\bPageShell\b/.test(b.text) || [...b.text.matchAll(/[a-z][a-z0-9]*(?:-[a-z0-9]+)*/g)].some((m) => (known.has(m[0]) || insteads.has(m[0])) && m[0] !== name);
        if (!instead) report(mdFile, b.line, "say what to start from instead: another template by name, or PageShell alone");
      }
    }
    for (const title of ["Frame", "Composition"]) {
      const s = section(title);
      if (s && !s.bullets.length && !s.text.length && !s.tables.length) report(mdFile, s.line, `"## ${title}" is empty`);
    }
    const partsTable = section("Parts")?.tables[0];
    const partsSection = section("Parts");
    if (partsSection && !partsTable) report(mdFile, partsSection.line, `"## Parts" needs a table | ${PARTS_HEADER.join(" | ")} |`);
    if (partsTable) {
      if (partsTable.header.join("|") !== PARTS_HEADER.join("|")) report(mdFile, partsTable.line, `the Parts table's header is | ${PARTS_HEADER.join(" | ")} |`);
      const rows = new Map(partsTable.rows.map((r) => [codeName(r.cells[0] ?? ""), r]));
      for (const [part, row] of rows) {
        const role = (row.cells[1] ?? "").trim().toLowerCase();
        if (!(part in parts)) report(mdFile, row.line, `part ${part} is not in registry-item.json's meta.template.parts`);
        else if (role !== parts[part]) report(mdFile, row.line, `part ${part} is ${role || "unmarked"} here and ${parts[part]} in registry-item.json`);
      }
      for (const part of Object.keys(parts)) if (!rows.has(part)) report(mdFile, partsTable.line, `part ${part} is missing from the Parts table`);
    }
    const contextSection = section("Context");
    const contextTable = contextSection?.tables[0];
    if (contextSection && !contextTable) report(mdFile, contextSection.line, `"## Context" needs a table | ${CONTEXT_HEADER.join(" | ")} |`);
    if (contextTable) {
      if (contextTable.header.join("|") !== CONTEXT_HEADER.join("|")) report(mdFile, contextTable.line, `the Context table's header is | ${CONTEXT_HEADER.join(" | ")} |`);
      const byKey = new Map(context.filter((c) => c.key).map((c) => [c.key, c]));
      const seen = new Set<string>();
      for (const row of contextTable.rows) {
        const key = contentKey(row.cells[1] ?? "");
        seen.add(key);
        const field = byKey.get(key);
        if (!field) {
          report(mdFile, row.line, `context ${key || "(empty)"} is not in registry-item.json's meta.template.context`);
          continue;
        }
        const cell = (row.cells[3] ?? "").replace(/`/g, "").trim().toLowerCase();
        const required = REQUIRED_CELL[cell];
        if (required === undefined) report(mdFile, row.line, `context ${key}: Required is yes or no, not ${cell || "empty"}`);
        else if (required !== field.required) report(mdFile, row.line, `context ${key} is ${required ? "required" : "not required"} here and ${field.required ? "required" : "not required"} in registry-item.json`);
        if (!(row.cells[2] ?? "").trim()) report(mdFile, row.line, `context ${key}: give the example domain's value`);
      }
      for (const key of byKey.keys()) if (!seen.has(key)) report(mdFile, contextTable.line, `context ${key} is missing from the Context table`);
    }
    const statesSection = section("States");
    const statesTable = statesSection?.tables[0];
    if (statesSection && !statesTable) report(mdFile, statesSection.line, `"## States" needs a table | ${STATES_HEADER.join(" | ")} |`);
    if (statesTable) {
      if (statesTable.header.join("|") !== STATES_HEADER.join("|")) report(mdFile, statesTable.line, `the States table's header is | ${STATES_HEADER.join(" | ")} |`);
      if (!statesTable.rows.length) report(mdFile, statesTable.line, "list every state the page ships with");
      const stories = storyExports(join(dir, "page.stories.tsx"));
      if (!existsSync(join(dir, "page.stories.tsx"))) report(`${name}/page.stories.tsx`, 1, "missing; every state is a story");
      else for (const row of statesTable.rows) {
        const story = codeName(row.cells[1] ?? "");
        if (!stories.has(story)) report(mdFile, row.line, `story ${story || "(empty)"} is not exported from page.stories.tsx`);
      }
    }

    // template.ko.md mirrors template.md.
    const koFile = `${name}/template.ko.md`;
    if (!existsSync(join(dir, "template.ko.md"))) {
      report(koFile, 1, "missing; every template has a Korean copy with the same sections and rows");
      continue;
    }
    const ko = parseTemplateDoc(readFileSync(join(dir, "template.ko.md"), "utf8"));
    checkTitle(ko, koFile, report);
    if (ko.sections.length !== en.sections.length) report(koFile, 1, `${ko.sections.length} sections; template.md has ${en.sections.length}`);
    en.sections.forEach((s, i) => {
      const k = ko.sections[i];
      if (!k) return;
      if (k.tables.length !== s.tables.length) report(koFile, k.line, `"## ${k.title}" has ${k.tables.length} tables; "## ${s.title}" in template.md has ${s.tables.length}`);
      s.tables.forEach((table, j) => {
        const kt = k.tables[j];
        if (!kt) return;
        if (kt.rows.length !== table.rows.length) report(koFile, kt.line, `"## ${k.title}" table has ${kt.rows.length} rows; template.md's "## ${s.title}" has ${table.rows.length}`);
      });
    });
    // Part and story names are code: the same in both copies.
    const column = (doc: ParsedDoc, index: number, cell: number) => doc.sections[index]?.tables[0]?.rows.map((r) => codeName(r.cells[cell] ?? "")).join(", ") ?? "";
    for (const [title, cell] of [["Parts", 0], ["Context", 1], ["States", 1]] as const) {
      const index = TEMPLATE_SECTIONS.indexOf(title);
      if (en.sections[index]?.title !== title || !ko.sections[index]) continue;
      const a = column(en, index, cell);
      const b = column(ko, index, cell);
      const what = title === "Parts" ? "parts" : title === "Context" ? "context fields" : "stories";
      if (a !== b) report(koFile, ko.sections[index].line, `${what} ${b || "none"}; template.md has ${a || "none"}`);
    }
  }
  problems.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return { templates: names, problems };
}

function checkTitle(doc: ParsedDoc, file: string, report: (file: string, line: number, message: string) => void): void {
  if (doc.titles.length !== 1) report(file, doc.titles[1]?.line ?? 1, "exactly one # title");
  if (!doc.question) report(file, doc.titles[0]?.line ?? 1, "after the title, one line: the question this page answers");
  else if (doc.question.followedByText) report(file, doc.question.line, "the question is one line; put more under the sections");
}
