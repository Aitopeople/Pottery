import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import type { ContentTranslations } from "../i18n/index.js";
import { readJson } from "../util.js";

/**
 * Page templates (design-system/templates/README.md): a whole page to start from, built as a shadcn
 * `registry:block`. The authoring metadata has the shape of a component's, with the page files and the
 * template's own metadata under `meta.template`.
 */

export type TemplatePartRole = "required" | "optional" | "example";
export const TEMPLATE_PART_ROLES: readonly TemplatePartRole[] = ["required", "optional", "example"];

export type TemplateFileType = "registry:page" | "registry:component" | "registry:example" | "registry:theme";
export const TEMPLATE_FILE_TYPES: readonly TemplateFileType[] = ["registry:page", "registry:component", "registry:example", "registry:theme"];

/** A request the template does not fit, and what to start from instead: another template, or `page-shell`. */
export interface TemplateNotFor {
  when: string;
  /** A template name or `page-shell`; absent in an older item that wrote the request as a plain string. */
  instead?: string;
}

/**
 * What the template needs to know from the request, keyed by the field of `content.ts` it fills.
 * `required` means the page cannot be built right without it: ask, or mark the assumption.
 */
export interface TemplateContextField {
  key: string;
  required: boolean;
  en: string;
  ko: string;
}

/** `meta.template` as find, info, build and the registry index read it: `notFor` structured, lists present. */
export interface TemplateMeta {
  /** Real tasks and their verification stories. Optional in registries predating 0.6. */
  workflow?: Record<"en" | "ko", { task: string; success: string; recovery: string }> & { stories: string[] };
  /** The question the page answers: what picks one variant of a page over another. */
  question: string;
  /** Words a request for this page uses, English and Korean. */
  keywords: string[];
  /** Requests it does not fit, each with what to start from instead. */
  notFor: TemplateNotFor[];
  /** Part name → whether a page keeps it (`required`), may drop it (`optional`) or replaces it (`example`). */
  parts: Record<string, TemplatePartRole>;
  /** What the request has to say; empty for an item written before the batch-2 contract. */
  context: TemplateContextField[];
  /** Words of the example domain (en and ko) that must not survive in a page built for another domain. */
  sampleTerms: string[];
  /**
   * Whether a page built from it is a screen people work in (`app`) or a page that presents (`marketing`), for
   * Drift's `scene-in-app`. Required when the name does not say it (`APP_TEMPLATE_NAME`).
   */
  surface?: TemplateSurface;
}

export type TemplateSurface = "app" | "marketing";
export const TEMPLATE_SURFACES: readonly TemplateSurface[] = ["app", "marketing"];

/**
 * Template names that say "a screen people work in" by themselves. Drift reads a template's surface from the
 * registry index and falls back to this; a template whose name does not match declares `meta.template.surface`.
 */
export const APP_TEMPLATE_NAME = /^(list|detail|form|settings|dashboard|queue|status)(-|$)/;

/** `meta.template` as written in registry-item.json: a `notFor` entry may still be a plain string. */
export interface TemplateMetaSource extends Omit<TemplateMeta, "notFor" | "context" | "sampleTerms"> {
  notFor: (string | TemplateNotFor)[];
  context?: TemplateContextField[];
  sampleTerms?: string[];
}

/** One `notFor` entry, structured: a plain string is a `when` with no `instead`. */
export function normalizeNotFor(entry: string | TemplateNotFor): TemplateNotFor {
  if (typeof entry === "string") return { when: entry };
  return { when: entry.when ?? "", ...(entry.instead ? { instead: entry.instead } : {}) };
}

/** The metadata as readers use it, from what an author wrote or an older registry index holds. */
export function normalizeTemplateMeta(meta: TemplateMetaSource | TemplateMeta): TemplateMeta {
  return {
    ...meta,
    keywords: meta.keywords ?? [],
    notFor: (meta.notFor ?? []).map(normalizeNotFor),
    parts: meta.parts ?? {},
    context: meta.context ?? [],
    sampleTerms: meta.sampleTerms ?? [],
  };
}

/** Translations of a template's text. `question` comes from template.<locale>.md when it is there. */
export type TemplateTranslations = Partial<Record<keyof ContentTranslations, { title?: string; description?: string; question?: string }>>;

/** Authoring metadata: design-system/templates/<name>/registry-item.json. */
export interface TemplateSource {
  name: string;
  title: string;
  /** English. Other languages go in `i18n`. */
  description: string;
  i18n?: ContentTranslations;
  dependencies?: string[];
  registryDependencies?: string[];
  files: { path: string; target: string; type: TemplateFileType }[];
  meta: {
    owner: string;
    maturity: Record<string, "experimental" | "beta" | "stable" | "deprecated">;
    template: TemplateMetaSource;
  };
}

export const TEMPLATES_DIR = "templates";

/** Template folders under `<system>/templates` that have a registry-item.json, sorted by name. */
export function readTemplateDirs(templatesDir: string): string[] {
  if (!existsSync(templatesDir)) return [];
  return readdirSync(templatesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(templatesDir, d.name, "registry-item.json")))
    .map((d) => d.name)
    .sort();
}

/** Every template's authoring metadata; none when the design system has no templates yet. */
export function readTemplateSources(systemDir: string): { dir: string; src: TemplateSource }[] {
  const templatesDir = join(systemDir, TEMPLATES_DIR);
  return readTemplateDirs(templatesDir).map((name) => ({ dir: join(templatesDir, name), src: readJson<TemplateSource>(join(templatesDir, name, "registry-item.json")) }));
}

/**
 * The question line of a template.md: the first non-empty line after the `#` title (a `>` quote is
 * unwrapped). Undefined when the file is missing or the line is not there.
 */
export function templateQuestion(file: string): string | undefined {
  if (!existsSync(file)) return undefined;
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  const title = lines.findIndex((l) => /^#\s+/.test(l));
  if (title < 0) return undefined;
  const line = lines.slice(title + 1).find((l) => l.trim());
  if (!line || /^#/.test(line)) return undefined;
  return line.trim().replace(/^>\s*/, "") || undefined;
}

/** Translations for the built item: the registry item's own, plus each language's question from template.<locale>.md. */
export function templateTranslations(dir: string, src: TemplateSource): TemplateTranslations | undefined {
  const out: TemplateTranslations = {};
  for (const [locale, text] of Object.entries(src.i18n ?? {})) out[locale as keyof TemplateTranslations] = { ...text };
  const koQuestion = templateQuestion(join(dir, "template.ko.md"));
  if (koQuestion) out.ko = { ...out.ko, question: koQuestion };
  return Object.keys(out).length ? out : undefined;
}

/**
 * The folder `pottery add <template>` installs into: the fixed start of the first `preview.pages` glob
 * (`src/pages/**\/*.tsx` → `src/pages`), so the dashboard renders the page without more setup.
 */
export function pagesDir(pageGlobs: readonly string[]): string {
  const first = pageGlobs[0]?.replace(/\\/g, "/").replace(/^\.\//, "");
  if (!first) return "src/pages";
  const fixed: string[] = [];
  for (const segment of first.split("/")) {
    if (/[*?{}[\]]/.test(segment) || /\.[jt]sx?$/.test(segment)) break;
    fixed.push(segment);
  }
  return fixed.join("/") || "src/pages";
}

const SOURCE_EXT = /\.(tsx|ts|jsx|js|mjs)$/;
/** `from "./x"`, `import "./x"` and `import("./x")` with a relative specifier. */
const RELATIVE_IMPORT = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.\.?\/[^"']*)\2/g;

/**
 * Template file paths, `<template>/<path>` without its extension, → the file's install target. A file
 * another template lists by path (`../shared/parts/LoadError.tsx`) keys as its own folder's.
 */
export function templateTargets(sources: readonly { src: TemplateSource }[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const { src } of sources) for (const f of src.files) map.set(posix.join(src.name, f.path).replace(SOURCE_EXT, ""), f.target);
  return map;
}

/**
 * In the design system a template's page imports `./parts/ListToolbar` and its stories import `./page`;
 * installed, the page is `list-page.tsx` and the part `list-page/parts/ListToolbar.tsx`. Rewrite each
 * relative import that points at a template file (this template's or another's) to the path between the
 * two install targets. Returns the other templates it imports from and does not list the file of, which
 * then install with it; a shared part the template lists in its own `files` installs as one of its files.
 */
export function rewriteTemplateImports(
  content: string,
  from: { template: string; path: string; target: string; files?: readonly string[] },
  targets: Map<string, string>,
): { content: string; templates: string[] } {
  const own = new Set((from.files ?? []).map((f) => posix.join(from.template, f).replace(SOURCE_EXT, "")));
  const used = new Set<string>();
  const out = content.replace(RELATIVE_IMPORT, (whole, lead: string, quote: string, spec: string) => {
    const resolved = posix.normalize(posix.join(posix.dirname(posix.join(from.template, from.path)), spec)).replace(SOURCE_EXT, "");
    const key = targets.has(resolved) ? resolved : targets.has(`${resolved}/index`) ? `${resolved}/index` : undefined;
    if (!key) return whole;
    const owner = key.split("/")[0];
    if (owner !== from.template && !own.has(key)) used.add(owner);
    let rel = posix.relative(posix.dirname(from.target), targets.get(key)!.replace(SOURCE_EXT, ""));
    if (!rel.startsWith(".")) rel = `./${rel}`;
    return `${lead}${quote}${rel}${quote}`;
  });
  return { content: out, templates: [...used].sort() };
}
