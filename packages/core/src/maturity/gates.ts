import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { checkTsx } from "../drift/tsx.js";
import { applyIgnores, isSuppressed } from "../drift/exceptions.js";
import { loadDriftRules } from "../drift/rules.js";
import { loadSpecRules } from "../drift/engine.js";
import { buildThemeIndex } from "../drift/theme.js";
import type { CheckContext } from "../drift/css.js";
import type { UsageIndex } from "../drift/usage.js";
import { coreMessages, getLocale } from "../i18n/index.js";
import { lintTemplates, type TemplateProblem } from "../templates/lint.js";
import { TEMPLATES_DIR } from "../templates/source.js";
import { applyClassMap, classNameAccepts, type ComponentSource, type ReviewRecord } from "../registry/build.js";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import { readJson } from "../util.js";
import { checkImmersive, loadImmersive, type ImmersiveGates } from "./immersive.js";

/**
 * The machine-checkable experimental → beta gates from MATURITY.md. The axe check runs in the
 * design system's test suite over every story (it needs a DOM). The human design review cannot be
 * checked, only whether one is recorded (`meta.reviews.design`); a beta or stable component without
 * one is reported as "design review pending", which does not fail the gate.
 */
export type GateId = "meta" | "spec" | "stories" | "drift" | "keyboard";
export const GATES: GateId[] = ["meta", "spec", "stories", "drift", "keyboard"];

export type Maturity = "experimental" | "beta" | "stable" | "deprecated";

export interface GateResult {
  gate: GateId;
  ok: boolean;
  problems: string[];
}

export interface ComponentGates {
  name: string;
  implementation: string;
  maturity: Maturity;
  /** False for library items (no UI file), which the component gates do not apply to. */
  applicable: boolean;
  interactive: boolean;
  gates: GateResult[];
  /** Every machine gate passes. */
  ready: boolean;
  /** Marked beta or stable but a gate fails: what CI fails on. */
  blocking: boolean;
  /** The recorded design review (`meta.reviews.design`), when there is a well-formed one. */
  designReview?: ReviewRecord;
  /** Beta or stable with no design review recorded. Reported, but not a failure. */
  reviewPending: boolean;
}

export interface TemplateGates {
  name: string;
  implementation: string | null;
  maturity: Maturity | null;
  problems: TemplateProblem[];
  blocking: boolean;
}

export interface MaturityReport {
  components: ComponentGates[];
  /** Catalog effects and recipes, with their own gates (immersive.ts). */
  immersive: ImmersiveGates[];
  /** Format findings only. Template lint does not certify readiness for promotion. */
  templates: TemplateGates[];
  summary: {
    /** Components only, as are `ready`, `reviewPending` and `byMaturity`. */
    total: number;
    ready: number;
    /** Everything CI fails on, including beta/stable templates with lint findings. */
    blocking: number;
    reviewPending: number;
    byMaturity: Record<Maturity, number>;
    immersive: { total: number; ready: number; blocking: number };
    templates: { total: number; passing: number; blocking: number };
  };
}

/** Section headings a spec needs, per language. Order is the order specs are written in. */
export const SPEC_SECTIONS = {
  en: { usage: "Usage", variants: "Variants", states: "States", accessibility: "Accessibility", spacing: "Spacing" },
  ko: { usage: "사용", variants: "변형", states: "상태", accessibility: "접근성", spacing: "간격" },
} as const;
type SectionKey = keyof (typeof SPEC_SECTIONS)["en"];

/** `## Heading` → body, for every second-level heading. */
export function specSections(markdown: string): Map<string, string> {
  const out = new Map<string, string>();
  const parts = markdown.replace(/\r\n/g, "\n").split(/^## +/m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf("\n");
    const heading = (nl < 0 ? part : part.slice(0, nl)).trim();
    out.set(heading, nl < 0 ? "" : part.slice(nl + 1));
  }
  return out;
}

export interface ListedItem {
  /** The variant or state, as written in backticks at the start of the bullet. */
  name: string;
  /** The story export that shows it: `→ \`Story\`` in the bullet, else the name in PascalCase. */
  story: string;
}

const pascal = (name: string) =>
  name
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");

/**
 * Variants and states a section lists: bullets that start with a name in backticks, e.g.
 * "- `disabled` — `disabled` prop; …" or "- `sm` · `md` · `lg` — sizes → `Sizes`".
 * Prose bullets (hover, pressed: interactions a static story cannot show) are not listed items.
 */
export function listedItems(section: string): ListedItem[] {
  const out: ListedItem[] = [];
  for (const line of section.split("\n")) {
    const m = /^\s*[-*]\s+`([^`]+)`/.exec(line);
    if (!m) continue;
    const story = /→\s*`([A-Za-z0-9_]+)`/.exec(line)?.[1] ?? pascal(m[1]);
    out.push({ name: m[1], story });
  }
  return out;
}

const RULES_BLOCK = /```pottery-rules\s*\n([\s\S]*?)```/;

// Base UI parts that render no control of their own.
const STATIC_BASE_UI = new Set(["avatar", "separator", "progress", "meter", "field", "fieldset", "form", "direction-provider", "scroll-area"]);
const INTERACTIVE_PACKAGES = ["cmdk", "embla-carousel-react", "react-day-picker", "react-resizable-panels"];

/**
 * Whether a component's own source renders something the user operates (and so needs a keyboard test).
 * `interactiveComponent` answers for other design-system components it imports (`@/components/ui/x`).
 */
export function isInteractiveSource(code: string, interactiveComponent: (name: string) => boolean = () => false): boolean {
  for (const m of code.matchAll(/from\s+["']([^"']+)["']/g)) {
    const spec = m[1];
    const base = /^@base-ui\/react\/([a-z-]+)/.exec(spec);
    if (base && !STATIC_BASE_UI.has(base[1])) return true;
    if (INTERACTIVE_PACKAGES.includes(spec)) return true;
    const own = /^@\/components\/ui\/([a-z0-9-]+)$/.exec(spec);
    if (own && interactiveComponent(own[1])) return true;
  }
  return /<(button|input|select|textarea|a)\b|\bonKeyDown\b|\btabIndex\b/.test(code);
}

/** A test file counts as a keyboard test when it drives the component from the keyboard. */
const KEYBOARD_TEST = /\b(keyboard|tab)\s*\(|fireEvent\.key(Down|Up)\b/;

interface Shared {
  drift: Omit<CheckContext, "file">;
  /** Interactive or not, by the name a product imports it as (`@/components/ui/<name>`). */
  interactive: (name: string) => boolean;
  /** Every Semantic token path. */
  tokenPaths: Set<string>;
}

interface LoadedComponent {
  dir: string;
  src: ComponentSource;
}

/** UI files of one implementation, with class placeholders filled in as `registry build` does. */
function uiSources(dir: string, src: ComponentSource, impl: string): { file: string; target: string; code: string }[] {
  const classFile = join(dir, `${src.name}.classes.json`);
  const classes = existsSync(classFile) ? readJson<Record<string, string>>(classFile) : {};
  return src.files
    .filter((f) => f.type === "registry:ui" && (!f.implementation || f.implementation === impl))
    .map((f) => ({
      file: f.path,
      target: f.target,
      code: applyClassMap(readFileSync(join(dir, f.path), "utf8").replace(/\r\n/g, "\n"), classes, `${src.name}/${f.path}`),
    }));
}

async function shared(systemDir: string, all: LoadedComponent[], impl: string | undefined): Promise<Shared> {
  const tokens = generateTokens(readTokenSource(systemDir));
  const byTarget = new Map<string, { code: string; explicit?: boolean }>();
  // Usage metadata from the sources, so the gate does not depend on a fresh `registry build`.
  const usage: UsageIndex = new Map();
  for (const { dir, src } of all) {
    const chosen = impl && impl in src.meta.maturity ? impl : Object.keys(src.meta.maturity)[0];
    const sources = uiSources(dir, src, chosen);
    for (const s of sources) byTarget.set(s.target.replace(/\.[jt]sx?$/, ""), { code: s.code, explicit: src.meta.interactive });
    const accepts = classNameAccepts(src, sources.map((s) => s.code));
    if (accepts || src.meta.composition) usage.set(src.name, { classNameAccepts: accepts, composition: src.meta.composition });
  }
  const memo = new Map<string, boolean>();
  const interactive = (name: string): boolean => {
    const hit = memo.get(name);
    if (hit !== undefined) return hit;
    memo.set(name, false); // an import cycle counts as not interactive
    const entry = byTarget.get(name);
    const value = entry ? (entry.explicit ?? isInteractiveSource(entry.code, interactive)) : false;
    memo.set(name, value);
    return value;
  };
  const drift = { theme: buildThemeIndex(tokens), rules: await loadDriftRules(systemDir), spec: loadSpecRules(systemDir), localVars: new Set<string>(), usage, inSystem: true };
  return { drift, interactive, tokenPaths: new Set(tokens.semantic.map((t) => t.path)) };
}

/**
 * A `meta.tokens` entry: a token path (`color.primary.default`), a group of them (`color.primary`
 * covers `.default`, `.hover`…), or a whole namespace (`spacing.*`, for layout primitives whose props
 * take any spacing token name).
 */
function isTokenEntry(entry: string, paths: Set<string>): boolean {
  const prefix = entry.endsWith(".*") ? entry.slice(0, -1) : `${entry}.`;
  if (!entry.endsWith(".*") && paths.has(entry)) return true;
  for (const p of paths) if (p.startsWith(prefix)) return true;
  return false;
}

const covers = (entry: string, used: string) => used === entry || used.startsWith(entry.endsWith(".*") ? entry.slice(0, -1) : `${entry}.`);

export interface MaturityOptions {
  /** Check only the named component, effect, recipe and template folders. */
  only?: string[];
  implementation?: string;
}

export async function checkMaturity(systemDir: string, options: MaturityOptions = {}): Promise<MaturityReport> {
  const componentsDir = join(systemDir, "components");
  const all: LoadedComponent[] = readdirSync(componentsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(componentsDir, d.name, "registry-item.json")))
    .map((d) => ({ dir: join(componentsDir, d.name), src: readJson<ComponentSource>(join(componentsDir, d.name, "registry-item.json")) }))
    .sort((a, b) => a.src.name.localeCompare(b.src.name));
  const immersiveItems = loadImmersive(systemDir);
  const lint = lintTemplates(join(systemDir, TEMPLATES_DIR), { only: options.only, locale: getLocale() });
  const folders = [...all, ...immersiveItems].map((c) => basename(c.dir)).concat(lint.templates);
  const unknown = options.only?.filter((n) => !folders.includes(n)) ?? [];
  if (unknown.length) throw new Error(coreMessages().maturity.unknownComponent(unknown.join(", ")));
  const env = await shared(systemDir, all, options.implementation);

  const components: ComponentGates[] = [];
  for (const { dir, src } of all) {
    if (options.only?.length && !options.only.includes(basename(dir))) continue;
    for (const impl of Object.keys(src.meta.maturity)) {
      if (options.implementation && impl !== options.implementation) continue;
      components.push(checkComponent(dir, src, impl, env));
    }
  }
  const immersive: ImmersiveGates[] = [];
  for (const { kind, dir, src } of immersiveItems) {
    if (options.only?.length && !options.only.includes(basename(dir))) continue;
    for (const impl of Object.keys(src.meta.maturity)) {
      if (options.implementation && impl !== options.implementation) continue;
      immersive.push(checkImmersive(kind, dir, src, impl));
    }
  }
  const byMaturity: Record<Maturity, number> = { experimental: 0, beta: 0, stable: 0, deprecated: 0 };
  for (const c of components) byMaturity[c.maturity]++;
  const immersiveBlocking = immersive.filter((i) => i.blocking).length;
  const templates: TemplateGates[] = [];
  for (const name of lint.templates) {
    const problems = lint.problems.filter((p) => p.file.startsWith(`${name}/`));
    const levels = Object.entries(lint.levels.get(name) ?? {});
    // Preserve diagnostics even when the manifest cannot supply a declared level.
    if (!levels.length) templates.push({ name, implementation: null, maturity: null, problems, blocking: false });
    for (const [implementation, maturity] of levels) {
      if (options.implementation && options.implementation !== implementation) continue;
      templates.push({ name, implementation, maturity, problems, blocking: problems.length > 0 && (maturity === "beta" || maturity === "stable") });
    }
  }
  const templateBlocking = templates.filter((t) => t.blocking).length;
  return {
    components,
    immersive,
    templates,
    summary: {
      total: components.length,
      ready: components.filter((c) => c.applicable && c.ready).length,
      blocking: components.filter((c) => c.blocking).length + immersiveBlocking + templateBlocking,
      reviewPending: components.filter((c) => c.reviewPending).length,
      byMaturity,
      immersive: { total: immersive.length, ready: immersive.filter((i) => i.ready).length, blocking: immersiveBlocking },
      templates: { total: templates.length, passing: templates.filter((t) => !t.problems.length).length, blocking: templateBlocking },
    },
  };
}

function checkComponent(dir: string, src: ComponentSource, impl: string, env: Shared): ComponentGates {
  const m = coreMessages().maturity;
  const maturity = src.meta.maturity[impl] as Maturity;
  const uiFiles = src.files.filter((f) => f.type === "registry:ui" && (!f.implementation || f.implementation === impl));
  const base = { name: src.name, implementation: impl, maturity };
  if (uiFiles.length === 0) return { ...base, applicable: false, interactive: false, gates: [], ready: true, blocking: false, reviewPending: false };

  const sources = uiSources(dir, src, impl);
  const interactive = src.meta.interactive ?? sources.some((s) => isInteractiveSource(s.code, env.interactive));


  // spec
  const specProblems: string[] = [];
  const listed: { variants: ListedItem[]; states: ListedItem[] } = { variants: [], states: [] };
  const names: Partial<Record<"en" | "ko", { variants: string[]; states: string[] }>> = {};
  for (const lang of ["en", "ko"] as const) {
    const file = lang === "en" ? "spec.md" : "spec.ko.md";
    const path = join(dir, file);
    if (!existsSync(path)) {
      specProblems.push(m.missingFile(file));
      continue;
    }
    const sections = specSections(readFileSync(path, "utf8"));
    const headings = SPEC_SECTIONS[lang];
    for (const key of Object.keys(headings) as SectionKey[]) {
      const body = sections.get(headings[key]);
      if (body === undefined || !body.trim()) {
        specProblems.push(m.missingSection(file, headings[key]));
        continue;
      }
      if (key === "spacing") {
        const block = RULES_BLOCK.exec(body);
        if (!block) specProblems.push(m.missingRulesBlock(file));
        else {
          try {
            const parsed: unknown = JSON.parse(block[1]);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
          } catch (error) {
            specProblems.push(m.badRulesBlock(file, error instanceof Error ? error.message : String(error)));
          }
        }
      }
    }
    const variants = listedItems(sections.get(headings.variants) ?? "");
    const states = listedItems(sections.get(headings.states) ?? "");
    if (sections.has(headings.states) && states.length === 0) specProblems.push(m.noListedStates(file));
    names[lang] = { variants: variants.map((i) => i.name), states: states.map((i) => i.name) };
    if (lang === "en") Object.assign(listed, { variants, states });
  }
  if (names.en && names.ko) {
    for (const kind of ["variants", "states"] as const) {
      const en = [...names.en[kind]].sort().join(", ");
      const ko = [...names.ko[kind]].sort().join(", ");
      if (en !== ko) specProblems.push(m.languagesDisagree(kind, en, ko));
    }
  }

  // stories
  const storyProblems: string[] = [];
  const storyFile = src.files.find((f) => f.type === "registry:example" && (!f.implementation || f.implementation === impl));
  if (!storyFile || !existsSync(join(dir, storyFile.path))) storyProblems.push(m.missingStories);
  else {
    const code = readFileSync(join(dir, storyFile.path), "utf8");
    const exported = new Set([...code.matchAll(/^export\s+const\s+([A-Za-z0-9_]+)/gm)].map((x) => x[1]));
    for (const item of [...listed.variants, ...listed.states]) {
      if (!exported.has(item.story)) storyProblems.push(m.missingStory(item.story, item.name));
    }
  }

  // drift on the component's own source, as installed (placeholders filled in)
  const driftProblems: string[] = [];
  const used = new Set<string>();
  for (const s of sources) {
    const out = checkTsx(s.code, { ...env.drift, file: `${src.name}/${s.file}` });
    for (const t of out.tokens) used.add(t);
    applyIgnores(out.findings, out.ignores);
    for (const f of out.findings) {
      // Raw elements inside a component are its implementation, as Drift treats installed files.
      if (f.rule === "raw-html" || f.severity === "off" || isSuppressed(f)) continue;
      driftProblems.push(`${s.file}:${f.line}:${f.column} ${f.rule} ${f.message}`);
    }
  }

  // meta: complete, and `tokens` lists what the source uses (empty is right for a component that uses none)
  const metaProblems: string[] = [];
  if (!src.meta.owner?.trim()) metaProblems.push(m.missingOwner);
  if (!src.meta.exports?.length) metaProblems.push(m.missingExports);
  if (!src.i18n?.ko?.description?.trim()) metaProblems.push(m.missingKoDescription);
  if (!Array.isArray(src.meta.tokens)) metaProblems.push(m.missingTokens);
  else {
    const declared = src.meta.tokens;
    const unknown = declared.filter((t) => !isTokenEntry(t, env.tokenPaths));
    if (unknown.length) metaProblems.push(m.unknownTokens(unknown.join(", ")));
    const unlisted = [...used].filter((u) => !declared.some((d) => covers(d, u))).sort();
    if (unlisted.length) metaProblems.push(m.unlistedTokens(unlisted.join(", ")));
  }
  const recorded = src.meta.reviews?.design;
  const designReview = recorded === undefined || isReviewRecord(recorded) ? recorded : undefined;
  if (recorded !== undefined && !designReview) metaProblems.push(m.badDesignReview);

  // keyboard
  const keyboardProblems: string[] = [];
  if (interactive) {
    const testFile = join(dir, `${src.name}.test.tsx`);
    if (!existsSync(testFile)) keyboardProblems.push(m.missingKeyboardTest(`${src.name}.test.tsx`));
    else if (!KEYBOARD_TEST.test(readFileSync(testFile, "utf8"))) keyboardProblems.push(m.noKeyboardInteraction(`${src.name}.test.tsx`));
  }

  const gates: GateResult[] = [
    { gate: "meta", ok: !metaProblems.length, problems: metaProblems },
    { gate: "spec", ok: !specProblems.length, problems: specProblems },
    { gate: "stories", ok: !storyProblems.length, problems: storyProblems },
    { gate: "drift", ok: !driftProblems.length, problems: driftProblems },
    { gate: "keyboard", ok: !keyboardProblems.length, problems: keyboardProblems },
  ];
  const ready = gates.every((g) => g.ok);
  const promoted = maturity === "beta" || maturity === "stable";
  return {
    ...base,
    applicable: true,
    interactive,
    gates,
    ready,
    blocking: !ready && promoted,
    ...(designReview ? { designReview } : {}),
    reviewPending: promoted && !designReview,
  };
}

/** `{ by, date: "YYYY-MM-DD", notes? }` with a real calendar date. */
function isReviewRecord(value: unknown): value is ReviewRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const r = value as Record<string, unknown>;
  if (typeof r.by !== "string" || !r.by.trim()) return false;
  if (r.notes !== undefined && typeof r.notes !== "string") return false;
  if (typeof r.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return false;
  const d = new Date(`${r.date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(r.date);
}

/** Plain-text report: one block per component that fails, then a summary. */
export function formatMaturityReport(report: MaturityReport, opts: { all?: boolean } = {}): string {
  const m = coreMessages().maturity;
  const lines: string[] = [];
  for (const c of report.components) {
    if (!c.applicable) {
      if (opts.all) lines.push(`  ${c.name} (${c.maturity}) — ${m.notApplicable}`);
      continue;
    }
    // The pending review is listed only with --all: it is not a failure, and the summary counts it.
    const pending = opts.all && c.reviewPending ? [m.reviewPending] : [];
    if (c.ready) {
      if (opts.all) lines.push(`✓ ${c.name} (${c.maturity})${pending.length ? ` — ${pending[0]}` : ""}`);
      continue;
    }
    const failed = c.gates.filter((g) => !g.ok);
    lines.push(`${c.blocking ? "✗" : "·"} ${c.name} (${c.maturity}) — ${[failed.map((g) => g.gate).join(", "), ...pending].join(" · ")}`);
    for (const g of failed) for (const p of g.problems) lines.push(`    ${g.gate}: ${p}`);
  }
  for (const i of report.immersive) {
    const label = `${i.kind} ${i.name} (${i.maturity})`;
    if (i.ready) {
      if (opts.all) lines.push(`✓ ${label}`);
      continue;
    }
    const failed = i.gates.filter((g) => !g.ok);
    lines.push(`${i.blocking ? "✗" : "·"} ${label} — ${failed.map((g) => g.gate).join(", ")}`);
    for (const g of failed) for (const p of g.problems) lines.push(`    ${g.gate} (${g.level}): ${p}`);
  }
  for (const template of report.templates ?? []) {
    const label = m.templateLabel(template.name, template.maturity);
    if (template.problems.length) {
      lines.push(`${template.blocking ? "✗" : "·"} ${label}`);
      for (const p of template.problems) lines.push(`    ${p.file}:${p.line} ${p.message}`);
    } else if (opts.all) lines.push(`✓ ${label}`);
  }
  const ready = [
    ...report.components.filter((c) => c.applicable && c.ready && c.maturity === "experimental").map((c) => c.name),
    ...report.immersive.filter((i) => i.ready && i.maturity === "experimental").map((i) => i.name),
  ];
  if (ready.length) lines.push("", m.readyForBeta(ready.join(", ")));
  const s = report.summary;
  // The component line counts components; effects and recipes get their own line.
  lines.push("", m.summary({ ...s, blocking: s.blocking - s.immersive.blocking - (s.templates?.blocking ?? 0) }));
  if (s.immersive.total) lines.push(m.immersiveSummary(s.immersive));
  if (s.templates?.total) lines.push(m.templateSummary(s.templates));
  return lines.join("\n");
}
