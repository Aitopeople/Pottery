import { capabilityTerms, discoveryTargets } from "../registry/contract.js";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { findConfigFile, loadConfig, type ResolvedConfig } from "../config.js";
import type { ContentTranslations } from "../i18n/index.js";
import { libModules, uiModules, type ComponentRole, type ComponentSource, type RegistryEffectEntry, type RegistryIndex, type RegistryRecipeEntry } from "../registry/build.js";
import { exportedNames, normalizeEffectMeta, normalizeRecipeMeta, readCatalogItemSources, type CatalogItemKind, type EffectMeta, type RecipeMeta } from "../effects/source.js";
import { readLock, type Lockfile } from "../registry/lock.js";
import { generateTokens } from "../tokens/generate.js";
import { readProjectTokens } from "../tokens/project.js";
import type { ResolvedToken, TokenSet } from "../tokens/types.js";
import { readJson } from "../util.js";

/** Where a command runs: a product project with a config, or a design-system repository. */
export interface PotteryContext {
  root: string;
  config?: ResolvedConfig;
  systemDir: string;
  /** The current directory is a design system (tokens/seeds.json and components/), not a product. */
  inSystem: boolean;
  registryDir: string;
  /** Import alias for installed component files. */
  alias: string;
  implementation: string;
  lock?: Lockfile;
}

export const DEFAULT_COMPONENT_ALIAS = "@/components/ui";

const isSystemDir = (dir: string) => existsSync(join(dir, "tokens", "seeds.json")) && existsSync(join(dir, "components"));

/** The context for `cwd`, or undefined when it is neither a product with a pottery config nor a design system. */
export async function loadContext(cwd: string): Promise<PotteryContext | undefined> {
  if (findConfigFile(cwd)) {
    const config = await loadConfig(cwd);
    return {
      root: cwd,
      config,
      systemDir: config.systemDir,
      inSystem: false,
      registryDir: config.components.registry,
      alias: config.components.alias,
      implementation: config.components.primitives,
      lock: readLock(cwd),
    };
  }
  if (!isSystemDir(cwd)) return undefined;
  const index = readRegistryIndexIfBuilt(join(cwd, "registry"));
  return {
    root: cwd,
    systemDir: cwd,
    inSystem: true,
    registryDir: join(cwd, "registry"),
    alias: DEFAULT_COMPONENT_ALIAS,
    implementation: index?.implementations[0] ?? "base-ui",
  };
}

/** The built registry index, or undefined before `pottery registry build` has run. */
export function readRegistryIndexIfBuilt(registryDir: string): RegistryIndex | undefined {
  const file = join(registryDir, "index.json");
  return existsSync(file) ? readJson<RegistryIndex>(file) : undefined;
}

export interface CatalogComponent {
  targets?: ReturnType<typeof discoveryTargets>;
  capabilityTerms?: string;
  name: string;
  title: string;
  /** English; other languages in `i18n`. */
  description: string;
  i18n?: ContentTranslations;
  exports: string[];
  roles?: ComponentRole[];
  uiModules?: Record<string, string[]>;
  /** Lib modules and the exports each holds (`@/lib/format` → `formatMoney`, …); see `RegistryIndex`. */
  modules?: Record<string, string[]>;
  /** Maturity of the implementation the project uses; undefined when the item has none. */
  maturity?: string;
  /** Whether the product installed it; undefined inside a design-system repository, which installs nothing. */
  installed?: boolean;
  /** Headings and first paragraphs of the English spec.md (empty when there is no spec). */
  spec: { en: string; ko: string };
}

/** A catalog effect or a recipe, as find and info read it. */
interface CatalogItemBase {
  capabilityTerms?: string;
  name: string;
  title: string;
  /** English; other languages in `i18n`. */
  description: string;
  i18n?: ContentTranslations;
  exports: string[];
  maturity?: string;
  /** Whether the product installed it; undefined inside a design-system repository. */
  installed?: boolean;
  registryDependencies: string[];
  /** Headings and first paragraphs of effect.md / recipe.md and their Korean versions. */
  spec: { en: string; ko: string };
}

export interface CatalogEffect extends CatalogItemBase {
  effect: EffectMeta;
}

export interface CatalogRecipe extends CatalogItemBase {
  recipe: RecipeMeta;
}

/** A standard GLSL chunk an effect's shader may call: `noise.simplex2`. */
export interface CatalogChunk {
  /** What `uses` in `defineEffect` names. */
  name: string;
  /** English; other languages in `i18n`. */
  description: string;
  i18n?: ContentTranslations;
  /** GLSL prototypes of what it declares: `float noise_simplex2(vec2 p)`. */
  signatures: string[];
}

export interface FindCatalog {
  tokens: ResolvedToken[];
  components: CatalogComponent[];
  /** Catalog effects; empty or absent when the design system has none. */
  effects?: CatalogEffect[];
  /** Recipes; empty or absent when the design system has none. */
  recipes?: CatalogRecipe[];
  /** Standard GLSL chunks; empty or absent when the design system has none. */
  chunks?: CatalogChunk[];
  alias: string;
}

/**
 * The searchable text of a component spec: every heading and the first paragraph (or first list item)
 * under it. The rest is detail an agent reads in the spec itself once it has found the component.
 */
export function specSummary(markdown: string): string {
  const out: string[] = [];
  let takeNext = true;
  let inFence = false;
  let inParagraph = false;
  for (const raw of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      inFence = !inFence;
      inParagraph = false;
      continue;
    }
    if (inFence) continue;
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      out.push(heading[1]);
      takeNext = true;
      inParagraph = false;
      continue;
    }
    if (!line) {
      if (inParagraph) takeNext = false;
      inParagraph = false;
      continue;
    }
    if (inParagraph) out.push(line);
    else if (takeNext) {
      out.push(line.replace(/^[-*]\s+/, ""));
      // A list item stands alone; a paragraph runs to the next blank line.
      if (/^[-*]\s/.test(line)) takeNext = false;
      else inParagraph = true;
    }
  }
  return out
    .join("\n")
    .replace(/`/g, "")
    .replace(/\s*→\s*\S+/g, "");
}

function readSpec(systemDir: string, name: string, folder = "components", spec = "spec"): { en: string; ko: string } {
  const read = (file: string) => {
    const path = join(systemDir, folder, name, file);
    return existsSync(path) ? specSummary(readFileSync(path, "utf8")) : "";
  };
  return { en: read(`${spec}.md`), ko: folder === "components" ? "" : read(`${spec}.ko.md`) };
}

/**
 * Effects or recipes from the built index, or from the authoring sources when the registry was never built or
 * was built before effects existed.
 */
function registryCatalogItems(systemDir: string, registryDir: string, kind: "effect"): RegistryEffectEntry[];
function registryCatalogItems(systemDir: string, registryDir: string, kind: "recipe"): RegistryRecipeEntry[];
function registryCatalogItems(systemDir: string, registryDir: string, kind: CatalogItemKind): (RegistryEffectEntry | RegistryRecipeEntry)[] {
  const index = readRegistryIndexIfBuilt(registryDir);
  const built = kind === "effect" ? index?.effects : index?.recipes;
  if (built) return built;
  return readCatalogItemSources(systemDir, kind).map(({ dir, src }) => {
    const main = src.files.filter((f) => f.type === "registry:ui" && existsSync(join(dir, f.path)));
    const exports = src.meta.exports ?? [...new Set(main.flatMap((f) => exportedNames(readFileSync(join(dir, f.path), "utf8"))))];
    const base = {
      name: src.name,
      title: src.title,
      description: src.description,
      ...(src.i18n ? { i18n: src.i18n } : {}),
      implementations: src.meta.maturity,
      capabilityTerms: capabilityTerms(src.meta.contract),
      registryDependencies: src.registryDependencies ?? [],
      exports,
    };
    return kind === "effect"
      ? { ...base, kind: "effect" as const, effect: normalizeEffectMeta(src.meta.effect ?? {}) }
      : { ...base, kind: "recipe" as const, recipe: normalizeRecipeMeta(src.meta.recipe ?? {}) };
  });
}

/** Registry items from the built index, or from the authoring sources when the registry was never built. */
function registryItems(systemDir: string, registryDir: string): RegistryIndex["items"] {
  const index = readRegistryIndexIfBuilt(registryDir);
  if (index) return index.items;
  const dir = join(systemDir, "components");
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, "registry-item.json")))
    .map((d) => {
      const src = readJson<ComponentSource>(join(dir, d.name, "registry-item.json"));
      const split = src.files.filter(f => f.type === "registry:ui").length > 1;
      const files = src.files.filter(f => (f.type === "registry:lib" || (split && f.type === "registry:ui")) &&
        existsSync(join(dir, d.name, f.path))).map(f => ({ ...f, content: readFileSync(join(dir, d.name, f.path), "utf8") }));
      return { name: src.name, title: src.title, description: src.description, i18n: src.i18n, implementations: src.meta.maturity,
        exports: src.meta.exports, targets: discoveryTargets(src.meta.contract), capabilityTerms: capabilityTerms(src.meta.contract), roles: src.meta.roles,
        modules: libModules(files, src.meta.exports), uiModules: uiModules(files, src.name, src.meta.exports) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** `effects/std/REFERENCE.md`, which the design system generates and ships: a section per chunk with its summary and prototypes. */
function readChunks(systemDir: string): CatalogChunk[] {
  const sections = (file: string) => {
    const path = join(systemDir, "effects", "std", file);
    const text = existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : "";
    return new Map([...text.matchAll(/^### `([\w.]+)`\n\n([^\n]+)\n([\s\S]*?)(?=^### |^## |(?![\s\S]))/gm)].map(([, id, summary, body]) => [id, { summary: summary.replace(/`/g, ""), body }]));
  };
  const korean = sections("REFERENCE.ko.md");
  return [...sections("REFERENCE.md")].map(([name, { summary, body }]) => {
    const ko = korean.get(name)?.summary;
    const declared = /```glsl\n([\s\S]*?)```/.exec(body)?.[1] ?? "";
    return { name, description: summary, ...(ko ? { i18n: { ko: { description: ko } } } : {}), signatures: declared.split("\n").filter((l) => l.includes("(")) };
  });
}

/** Tokens, components, effects, recipes and GLSL chunks to search. `specs: false` skips reading spec files (info lists components without them). */
export function loadCatalog(context: PotteryContext, tokens: TokenSet = generateTokens(readProjectTokens(context.systemDir, context.config)), options: { specs?: boolean } = {}): FindCatalog {
  const installed = new Set(Object.keys(context.lock?.components ?? {}));
  const lib = context.config?.raw.components?.libDir;
  const components = registryItems(context.systemDir, context.registryDir).map((item) => ({
    name: item.name,
    title: item.title,
    description: item.description,
    ...(item.i18n ? { i18n: item.i18n } : {}),
    exports: item.exports,
    capabilityTerms: item.capabilityTerms,
    ...(item.roles ? { roles: item.roles } : {}),
    ...(item.targets && { targets: item.targets }),
    ...(item.uiModules ? { uiModules: item.uiModules } : {}),
    ...(item.modules ? { modules: lib ? Object.fromEntries(Object.entries(item.modules).map(([path, names]) =>
      [path.replace(/^@\/lib\//, "@" + lib.slice(3) + "/"), names])) : item.modules } : {}),
    maturity: item.implementations[context.implementation],
    ...(context.config ? { installed: installed.has(item.name) } : {}),
    spec: options.specs === false ? { en: "", ko: "" } : readSpec(context.systemDir, item.name),
  }));
  const catalogItem = (entry: RegistryEffectEntry | RegistryRecipeEntry, folder: string, spec: string) => ({
    name: entry.name,
    title: entry.title,
    description: entry.description,
    ...(entry.i18n ? { i18n: entry.i18n } : {}),
    exports: entry.exports,
    capabilityTerms: entry.capabilityTerms,
    maturity: entry.implementations[context.implementation],
    ...(context.config ? { installed: installed.has(entry.name) } : {}),
    registryDependencies: entry.registryDependencies,
    spec: options.specs === false ? { en: "", ko: "" } : readSpec(context.systemDir, entry.name, folder, spec),
  });
  const effects = registryCatalogItems(context.systemDir, context.registryDir, "effect").map((e) => ({ ...catalogItem(e, "effects", "effect"), effect: normalizeEffectMeta(e.effect) }));
  const recipes = registryCatalogItems(context.systemDir, context.registryDir, "recipe").map((r) => ({ ...catalogItem(r, "recipes", "recipe"), recipe: normalizeRecipeMeta(r.recipe) }));
  return { tokens: tokens.semantic, components, effects, recipes, chunks: options.specs === false ? [] : readChunks(context.systemDir), alias: context.alias };
}
