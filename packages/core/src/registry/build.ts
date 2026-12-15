import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { classifyDependencies, type DependencyRoles } from "./dependencies.js";
import type { ContentTranslations } from "../i18n/index.js";
import { readJson, writeFileAtomic } from "../util.js";
import type { ClassNameAccepts, CompositionRule } from "../drift/usage.js";
import { normalizeTemplateMeta, readTemplateSources, rewriteTemplateImports, templateTargets, templateTranslations, type TemplateMeta, type TemplateTranslations } from "../templates/source.js";
import {
  checkCatalogItem,
  exportedNames,
  normalizeEffectMeta,
  normalizeRecipeMeta,
  readCatalogItemSources,
  type CatalogItemKind,
  type CatalogItemSource,
  type EffectMeta,
  type RecipeMeta,
} from "../effects/source.js";

/** A human review recorded in `registry-item.json` (MATURITY.md): who did it, when, and what they noted. */
export interface ReviewRecord {
  by: string;
  /** YYYY-MM-DD. */
  date: string;
  notes?: string;
}

/** Human reviews a component has been through. A beta or stable component without `design` is "design review pending". */
export interface ComponentReviews {
  /** Experimental → beta: the implementation matches the spec. */
  design?: ReviewRecord;
}

/** Authoring metadata: design-system/components/<name>/registry-item.json. */
export interface ComponentRole {
  /** An actual export from this item. Aliases explain an intent without fixing product fields. */
  export: string;
  en: string[];
  ko: string[];
  when: { en: string; ko: string };
}

export function validateComponentRoles(name: string, symbols: string[], roles?: ComponentRole[]) {
  const aliases = new Set<string>();
  if (roles === undefined) return;
  if (!Array.isArray(roles)) throw Error(name + " roles must be an array");
  for (const role of roles) {
    if (!symbols.includes(role?.export)) throw Error(name + " role references unknown export " + role?.export);
    for (const lang of ["en", "ko"] as const) {
      if (!Array.isArray(role[lang]) || !role[lang].length || typeof role.when?.[lang] !== "string" || !role.when[lang].trim()) {
        throw Error(name + " role needs aliases and guidance in " + lang);
      }
      for (const alias of role[lang]) {
        if (typeof alias !== "string" || !alias.trim()) throw Error(name + " empty role in " + lang);
        const key = lang + ":" + alias.normalize("NFC").toLowerCase().replace(/[\s_-]+/g, "");
        if (aliases.has(key)) throw Error(name + " duplicate role alias " + alias);
        aliases.add(key);
      }
    }
  }
}

export interface ComponentSource {
  name: string;
  title: string;
  /** English. Other languages go in `i18n`. */
  description: string;
  i18n?: ContentTranslations;
  dependencies?: string[];
  registryDependencies?: string[];
  /** Files per implementation. A file without `implementation` is shared by every implementation. */
  files: { path: string; target: string; type: "registry:ui" | "registry:lib" | "registry:example"; implementation?: string }[];
  meta: {
    owner: string;
    maturity: Record<string, "experimental" | "beta" | "stable" | "deprecated">;
    exports: string[];
    tokens?: string[];
    client?: boolean;
    /** Whether it needs a keyboard test for the beta gate. Inferred from the source when absent. */
    interactive?: boolean;
    reviews?: ComponentReviews;
    /**
     * Export name → look classes its `className` is documented to take, beyond placement (Box takes
     * `background` and `border`). Drift's layout-only-classname accepts these groups on that export.
     */
    classNameAccepts?: ClassNameAccepts;
    /** Export name → parts it requires (DialogContent requires DialogTitle). Drift's complete-composition checks it. */
    composition?: Record<string, CompositionRule>;
    roles?: ComponentRole[];
  };
}

/** Built item: shadcn registry-item.json compatible, Pottery data under `meta.pottery`. */
export interface RegistryItem {
  $schema: string;
  name: string;
  /** `registry:block` is a page template (design-system/templates). */
  type: "registry:ui" | "registry:lib" | "registry:block";
  title: string;
  description: string;
  dependencies: string[];
  registryDependencies: string[];
  files: { path: string; type: string; target: string; content: string }[];
  meta: {
    pottery: {
      /** Optional for compatibility with older published registries. */
      dependencyRoles?: DependencyRoles;
      version: string;
      implementation: string;
      maturity: string;
      owner: string;
      exports: string[];
      tokens: string[];
      client: boolean;
      reviews?: ComponentReviews;
      i18n?: ContentTranslations | TemplateTranslations;
      classNameAccepts?: ClassNameAccepts;
      composition?: Record<string, CompositionRule>;
      roles?: ComponentRole[];
      /** Page templates only. */
      template?: TemplateMeta;
      /** Catalog effects only (design-system/effects). */
      effect?: EffectMeta;
      /** Recipes only (design-system/recipes). */
      recipe?: RecipeMeta;
    };
  };
}

/** A page template in the registry index: what find, info and build read without the sources. */
export interface RegistryTemplateEntry {
  name: string;
  kind: "template";
  title: string;
  description: string;
  i18n?: TemplateTranslations;
  /** Implementation → maturity. */
  implementations: Record<string, string>;
  /** Components the template installs with it. */
  registryDependencies: string[];
  template: TemplateMeta;
}

/** An effect or a recipe in the registry index: what find, info and the skill read without the sources. */
interface RegistryCatalogEntry {
  name: string;
  title: string;
  description: string;
  i18n?: ContentTranslations;
  /** Implementation → maturity. */
  implementations: Record<string, string>;
  /** Items it installs with it (`effects`, other effects, components). */
  registryDependencies: string[];
  /** What a page imports from it. */
  exports: string[];
}

export interface RegistryEffectEntry extends RegistryCatalogEntry {
  kind: "effect";
  effect: EffectMeta;
}

export interface RegistryRecipeEntry extends RegistryCatalogEntry {
  kind: "recipe";
  recipe: RecipeMeta;
}

export interface RegistryIndex {
  name: string;
  version: string;
  implementations: string[];
  items: {
    name: string;
    title: string;
    description: string;
    i18n?: ContentTranslations;
    implementations: Record<string, string>;
    exports: string[];
    /**
     * Where each export of a `registry:lib` file is imported from: `@/lib/format` → `formatMoney`, …. A lib
     * file installs to src/lib, not under the component alias, and one item can ship several (utils does).
     * Absent when the item ships no lib file that holds one of its exports.
     */
    modules?: Record<string, string[]>;
    reviews?: ComponentReviews;
    /** Read by Drift in a product, which has the built registry but not the sources. */
    classNameAccepts?: ClassNameAccepts;
    composition?: Record<string, CompositionRule>;
    roles?: ComponentRole[];
  }[];
  /**
   * Page templates, apart from `items` so that everything reading `items` as components (init's
   * `--components all`, the dashboard, Drift) keeps doing so. Absent in a registry built before templates.
   */
  templates?: RegistryTemplateEntry[];
  /** Catalog effects, apart from `items` like templates. Absent in a registry built before effects. */
  effects?: RegistryEffectEntry[];
  /** Recipes, apart from `items` like templates. Absent in a registry built before recipes. */
  recipes?: RegistryRecipeEntry[];
}

const PLACEHOLDER = /\bcn-([a-z0-9]+(?:-[a-z0-9]+)*)\b/g;

/** Replace `cn-<key>` placeholders with the shared class map. Unknown keys fail the build. */
export function applyClassMap(source: string, classes: Record<string, string>, file: string): string {
  const out = source.replace(PLACEHOLDER, (match, key: string) => {
    if (!(key in classes)) throw new Error(`${file}: placeholder ${match} has no entry in the class map`);
    return classes[key];
  });
  const leftover = /\bcn-[a-z]/.exec(out);
  if (leftover) throw new Error(`${file}: unreplaced placeholder near "${out.slice(leftover.index, leftover.index + 30)}"`);
  return out;
}

/**
 * `meta.classNameAccepts` plus the exports that are bare primitive parts (`export const PopoverTrigger =
 * Base.Trigger`): they carry no classes of their own, so the caller's className is their only look.
 */
export function classNameAccepts(src: ComponentSource, uiCode: string[]): ClassNameAccepts | undefined {
  const out: ClassNameAccepts = { ...src.meta.classNameAccepts };
  for (const code of uiCode) {
    for (const m of code.matchAll(/^export const ([A-Z]\w*) = \w+\.\w+;$/gm)) if (src.meta.exports.includes(m[1])) out[m[1]] ??= ["*"];
  }
  return Object.keys(out).length ? out : undefined;
}

export interface BuildRegistryResult {
  index: RegistryIndex;
  written: string[];
}

/**
 * Build each page template into a `registry:block` per implementation, next to the components: a
 * template installs through the same path and the same lock as a component. Template files carry no
 * class-map placeholders; their relative imports are rewritten for the install targets.
 */
function buildTemplates(systemDir: string, version: string, componentNames: Set<string>, items: RegistryItem[]): RegistryTemplateEntry[] {
  const sources = readTemplateSources(systemDir);
  const targets = templateTargets(sources);
  const entries: RegistryTemplateEntry[] = [];
  for (const { dir, src } of sources) {
    if (componentNames.has(src.name)) throw new Error(`templates/${src.name}: a component has the same name; \`pottery add ${src.name}\` could only install one of them`);
    const i18n = templateTranslations(dir, src);
    // A part shared from another template (README: imported by path) installs that template with this one.
    const imported = new Set<string>();
    const files = src.files.map((f) => {
      const source = readFileSync(join(dir, f.path), "utf8").replace(/\r\n/g, "\n");
      const { content, templates } = rewriteTemplateImports(source, { template: src.name, path: f.path, target: f.target, files: src.files.map((x) => x.path) }, targets);
      for (const t of templates) imported.add(t);
      return { path: f.target, type: f.type, target: f.target, content };
    });
    const registryDependencies = [...new Set([...(src.registryDependencies ?? []), ...imported])];
    // Built structured: a plain-string notFor becomes { when }, a missing context or sampleTerms an empty list.
    const template = normalizeTemplateMeta(src.meta.template);
    for (const impl of Object.keys(src.meta.maturity)) {
      const item: RegistryItem = {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: src.name,
        type: "registry:block",
        title: src.title,
        description: src.description,
        dependencies: src.dependencies ?? [],
        registryDependencies,
        files,
        meta: {
          pottery: {
            version,
            implementation: impl,
            maturity: src.meta.maturity[impl],
            owner: src.meta.owner,
            exports: [],
            tokens: [],
            client: false,
            ...(i18n ? { i18n } : {}),
            template,
          },
        },
      };
      items.push(item);
    }
    entries.push({
      name: src.name,
      kind: "template",
      title: src.title,
      description: src.description,
      ...(i18n ? { i18n } : {}),
      implementations: { ...src.meta.maturity },
      registryDependencies,
      template,
    });
  }
  return entries;
}

/**
 * Build each effect and recipe into a `registry:ui` per implementation, with `meta.pottery.effect` or
 * `meta.pottery.recipe`. Their files carry no class-map placeholders and import each other by alias
 * (`@/components/ui/effects/<name>`), so they are copied as written.
 */
function buildCatalogItems<K extends CatalogItemKind>(
  kind: K,
  sources: { dir: string; src: CatalogItemSource }[],
  version: string,
  items: RegistryItem[],
): (K extends "effect" ? RegistryEffectEntry : RegistryRecipeEntry)[] {
  const entries: (RegistryEffectEntry | RegistryRecipeEntry)[] = [];
  for (const { dir, src } of sources) {
    const files = src.files.map((f) => ({ path: f.target, type: f.type, target: f.target, content: readFileSync(join(dir, f.path), "utf8").replace(/\r\n/g, "\n") }));
    const exports = src.meta.exports ?? [...new Set(files.filter((f) => f.type === "registry:ui").flatMap((f) => exportedNames(f.content)))];
    const own = kind === "effect" ? { effect: normalizeEffectMeta(src.meta.effect!) } : { recipe: normalizeRecipeMeta(src.meta.recipe!) };
    for (const impl of Object.keys(src.meta.maturity)) {
      const item: RegistryItem = {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: src.name,
        type: "registry:ui",
        title: src.title,
        description: src.description,
        dependencies: src.dependencies ?? [],
        registryDependencies: src.registryDependencies ?? [],
        files,
        meta: {
          pottery: {
            version,
            implementation: impl,
            maturity: src.meta.maturity[impl],
            owner: src.meta.owner,
            exports,
            tokens: [],
            client: src.meta.client ?? false,
            ...(src.i18n ? { i18n: src.i18n } : {}),
            ...own,
          },
        },
      };
      items.push(item);
    }
    entries.push({
      name: src.name,
      kind,
      title: src.title,
      description: src.description,
      ...(src.i18n ? { i18n: src.i18n } : {}),
      implementations: { ...src.meta.maturity },
      registryDependencies: src.registryDependencies ?? [],
      exports,
      ...own,
    } as RegistryEffectEntry | RegistryRecipeEntry);
  }
  return entries as (K extends "effect" ? RegistryEffectEntry : RegistryRecipeEntry)[];
}

/**
 * Rules for effects and recipes before anything is built: each item's own metadata, effects depending only
 * on `effects` and other effects, and no name shared with a component, a template or each other (`pottery add
 * <name>` could install only one of them).
 */
function checkCatalogItems(effects: { dir: string; src: CatalogItemSource }[], recipes: { dir: string; src: CatalogItemSource }[], taken: Map<string, string>): void {
  const problems: string[] = [];
  const effectNames = new Set(effects.map((e) => e.src.name));
  for (const [kind, sources] of [["effect", effects], ["recipe", recipes]] as const) {
    for (const { dir, src } of sources) {
      const where = `${kind === "effect" ? "effects" : "recipes"}/${src.name}`;
      for (const p of checkCatalogItem(kind, dir, src)) problems.push(`${where}: ${p}`);
      if (kind === "effect") {
        const others = (src.registryDependencies ?? []).filter((d) => d !== "effects" && !effectNames.has(d));
        if (others.length) problems.push(`${where}: an effect may depend only on "effects" and other effects, not ${others.join(", ")}`);
      }
      const clash = taken.get(src.name);
      if (clash) problems.push(`${where}: ${clash} has the same name; \`pottery add ${src.name}\` could only install one of them`);
      else taken.set(src.name, `the ${kind} ${where}`);
    }
  }
  if (problems.length) throw new Error(`Effects and recipes (design-system/effects/README.md, design-system/recipes/README.md):\n  ${problems.join("\n  ")}`);
}

/** An item and its sources, as read for the dependency check: name, declared dependencies, file paths. */
interface DeclaredItem {
  name: string;
  registryDependencies: string[];
  files: { path: string; target: string; type: string }[];
  dir: string;
}

/** The import path of a `registry:lib` file: `format.ts` → `@/lib/format`, `effects/index.ts` → `@/lib/effects`. */
function libModulePath(target: string): string {
  const base = target.replace(/\.[cm]?[jt]sx?$/, "");
  return `@/lib/${base.endsWith("/index") ? base.slice(0, -"/index".length) : base}`;
}

/** What a file lets a page import by name: its own exports and the ones it re-exports (`export { a } from`). Types are left out. */
function importableNames(code: string): string[] {
  const out = new Set(exportedNames(code));
  for (const m of code.matchAll(/^export\s*\{([^}]*)\}\s*from/gm)) {
    for (const part of m[1].split(",")) {
      const name = part.trim();
      if (name && !name.startsWith("type ")) out.add(name.split(/\s+as\s+/).pop()!.trim());
    }
  }
  return [...out];
}

/**
 * The lib modules of an item and the declared exports each one holds, for `pottery find` to write the import
 * line a page needs. An export goes to one module: the folder's index when it re-exports the name (what a
 * page imports from), otherwise the first file that defines it. Undefined when no lib file holds an export.
 */
export function libModules(files: { target: string; type: string; content: string }[], exports: string[]): Record<string, string[]> | undefined {
  const lib = files.filter((f) => f.type === "registry:lib").map((f) => ({ path: libModulePath(f.target), index: /(^|\/)index\.[cm]?[jt]sx?$/.test(f.target), names: new Set(importableNames(f.content)) }));
  const ordered = [...lib.filter((f) => f.index), ...lib.filter((f) => !f.index)];
  const modules: Record<string, string[]> = {};
  for (const name of exports) {
    const home = ordered.find((f) => f.names.has(name));
    if (home) (modules[home.path] ??= []).push(name);
  }
  return Object.keys(modules).length ? modules : undefined;
}

/** Which item ships each importable module: `@/components/ui/button` → button, `@/lib/format` → utils. */
function moduleOwners(items: DeclaredItem[]): Map<string, string> {
  const owners = new Map<string, string>();
  for (const item of items) {
    for (const f of item.files) {
      const base = f.target.replace(/\.[cm]?[jt]sx?$/, "");
      // A folder's index.ts is imported by the folder's name too: `@/lib/effects` is effects/index.ts.
      const bases = base.endsWith("/index") ? [base, base.slice(0, -"/index".length)] : [base];
      for (const b of bases) {
        if (f.type === "registry:ui") owners.set(`@/components/ui/${b}`, item.name);
        if (f.type === "registry:lib") owners.set(`@/lib/${b}`, item.name);
      }
    }
  }
  return owners;
}

/**
 * Items a file imports that its item does not install, directly or through its dependencies. Every
 * file installs, stories included, so a story that imports `@/components/ui/input` needs `input`:
 * without it the project that adds the item fails its typecheck.
 */
export function undeclaredDependencies(item: DeclaredItem, contents: string[], owners: Map<string, string>, depsOf: Map<string, string[]>): string[] {
  const installed = new Set<string>([item.name]);
  const queue = [...item.registryDependencies];
  while (queue.length) {
    const name = queue.shift()!;
    if (installed.has(name)) continue;
    installed.add(name);
    queue.push(...(depsOf.get(name) ?? []));
  }
  const missing = new Set<string>();
  for (const code of contents) {
    // The whole path: `@/components/ui/effects/grain` is the grain effect, not an item named "effects".
    for (const m of code.matchAll(/\bfrom\s+["'](@\/(?:components\/ui|lib)\/[\w-]+(?:\/[\w.-]+)*)["']/g)) {
      const owner = owners.get(m[1]);
      if (owner && !installed.has(owner)) missing.add(owner);
    }
  }
  return [...missing].sort();
}

type DeclaredSource = { dir: string; src: { name: string; registryDependencies?: string[]; files: { path: string; target: string; type: string }[] } };

/** Fails the build when the files of any component, template, effect or recipe import an item it does not install. */
function checkDependencies(...groups: DeclaredSource[][]) {
  const items: DeclaredItem[] = groups.flat().map(({ dir, src }) => ({ name: src.name, registryDependencies: src.registryDependencies ?? [], files: src.files, dir }));
  const owners = moduleOwners(items);
  const depsOf = new Map(items.map((i) => [i.name, i.registryDependencies]));
  const problems: string[] = [];
  for (const item of items) {
    const contents = item.files.map((f) => readFileSync(join(item.dir, f.path), "utf8"));
    const missing = undeclaredDependencies(item, contents, owners, depsOf);
    if (missing.length) problems.push(`${item.name}: imports ${missing.join(", ")} without listing ${missing.length === 1 ? "it" : "them"} in registryDependencies`);
  }
  if (problems.length) throw new Error(`Every file an item installs, stories included, must only import what the item installs:\n  ${problems.join("\n  ")}`);
}

/**
 * Build every component, page template, effect and recipe into one file per implementation: registry/v<version>/<impl>/<name>.json.
 * Versioned paths stay fixed, so `update` can always fetch the exact version a project installed.
 */
export function buildRegistry(systemDir: string): BuildRegistryResult {
  const pkg = readJson<{ name: string; version: string }>(join(systemDir, "package.json"));
  const componentsDir = join(systemDir, "components");
  const sources: { dir: string; src: ComponentSource }[] = readdirSync(componentsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(componentsDir, d.name, "registry-item.json")))
    .map((d) => ({ dir: join(componentsDir, d.name), src: readJson<ComponentSource>(join(componentsDir, d.name, "registry-item.json")) }));

  const templateSources = readTemplateSources(systemDir);
  const effects = readCatalogItemSources(systemDir, "effect");
  const recipes = readCatalogItemSources(systemDir, "recipe");
  // Before anything is written, so a failing check leaves the previous registry as it was.
  const taken = new Map<string, string>([...sources.map(({ src }) => [src.name, `the component ${src.name}`] as const), ...templateSources.map(({ src }) => [src.name, `the template ${src.name}`] as const)]);
  checkCatalogItems(effects, recipes, taken);
  checkDependencies(sources, templateSources, effects, recipes);

  const implementations = new Set<string>();
  for (const { src } of sources) for (const impl of Object.keys(src.meta.maturity)) implementations.add(impl);

  const index: RegistryIndex = { name: pkg.name, version: pkg.version, implementations: [...implementations], items: [] };
  const written: string[] = [];
  const items: RegistryItem[] = [];

  for (const { dir, src } of sources) {
    validateComponentRoles(src.name, src.meta.exports, src.meta.roles);
    const classFile = join(dir, `${src.name}.classes.json`);
    const classes = existsSync(classFile) ? readJson<Record<string, string>>(classFile) : {};
    const implVersions: Record<string, string> = {};
    // The index serves every implementation: an export bare in any of them is listed.
    const indexAccepts: ClassNameAccepts = {};
    let modules: Record<string, string[]> | undefined;
    for (const impl of Object.keys(src.meta.maturity)) {
      const files = src.files
        .filter((f) => !f.implementation || f.implementation === impl)
        .map((f) => ({
          path: f.target,
          type: f.type,
          target: f.target,
          content: applyClassMap(readFileSync(join(dir, f.path), "utf8").replace(/\r\n/g, "\n"), classes, `${src.name}/${f.path}`),
        }));
      const accepts = classNameAccepts(src, files.filter((f) => f.type === "registry:ui").map((f) => f.content));
      if (accepts) Object.assign(indexAccepts, accepts);
      // Lib files are shared by the implementations in practice; the first one that has any speaks for the item.
      modules ??= libModules(files, src.meta.exports);
      const item: RegistryItem = {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: src.name,
        type: src.files.some((f) => f.type === "registry:ui") ? "registry:ui" : "registry:lib",
        title: src.title,
        description: src.description,
        dependencies: src.dependencies ?? [],
        registryDependencies: src.registryDependencies ?? [],
        files,
        meta: {
          pottery: {
            version: pkg.version,
            implementation: impl,
            maturity: src.meta.maturity[impl],
            owner: src.meta.owner,
            exports: src.meta.exports,
            tokens: src.meta.tokens ?? [],
            client: src.meta.client ?? false,
            ...(src.meta.reviews ? { reviews: src.meta.reviews } : {}),
            ...(src.i18n ? { i18n: src.i18n } : {}),
            ...(accepts ? { classNameAccepts: accepts } : {}),
            ...(src.meta.composition ? { composition: src.meta.composition } : {}),
            ...(src.meta.roles ? { roles: src.meta.roles } : {}),
          },
        },
      };
      items.push(item);
      implVersions[impl] = src.meta.maturity[impl];
    }
    index.items.push({
      name: src.name,
      title: src.title,
      description: src.description,
      ...(src.i18n ? { i18n: src.i18n } : {}),
      implementations: implVersions,
      exports: src.meta.exports,
      ...(modules ? { modules } : {}),
      ...(src.meta.reviews ? { reviews: src.meta.reviews } : {}),
      ...(Object.keys(indexAccepts).length ? { classNameAccepts: indexAccepts } : {}),
      ...(src.meta.composition ? { composition: src.meta.composition } : {}),
      ...(src.meta.roles ? { roles: src.meta.roles } : {}),
    });
  }
  index.items.sort((a, b) => a.name.localeCompare(b.name));
  index.templates = buildTemplates(systemDir, pkg.version, new Set(index.items.map((i) => i.name)), items);
  index.effects = buildCatalogItems("effect", effects, pkg.version, items);
  index.recipes = buildCatalogItems("recipe", recipes, pkg.version, items);
  for (const impl of new Set(items.map(item => item.meta.pottery.implementation))) {
    classifyDependencies(items.filter(item => item.meta.pottery.implementation === impl));
  }
  for (const item of items) {
    const out = join(systemDir, "registry", `v${pkg.version}`, item.meta.pottery.implementation, `${item.name}.json`);
    mkdirSync(join(out, ".."), { recursive: true });
    writeFileAtomic(out, JSON.stringify(item, null, 2) + "\n");
    written.push(out);
  }
  const indexFile = join(systemDir, "registry", "index.json");
  writeFileAtomic(indexFile, JSON.stringify(index, null, 2) + "\n");
  written.push(indexFile);
  return { index, written };
}
