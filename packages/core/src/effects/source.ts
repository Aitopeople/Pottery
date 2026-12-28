import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ContentTranslations } from "../i18n/index.js";
import { readJson } from "../util.js";

/**
 * Catalog effects (design-system/effects/README.md) and recipes (design-system/recipes/README.md): items
 * with the shape of a component's, built as `registry:ui` with their own metadata under `meta.effect` or
 * `meta.recipe`. An effect installs to `<components.dir>/effects/`, a recipe to `<components.dir>/recipes/`.
 */

export type CatalogItemKind = "effect" | "recipe";

export const EFFECT_KINDS = ["generator", "shape", "pointwise", "warp", "gather", "history"] as const;
export const EFFECT_TIERS = ["T0", "T1", "T2", "T3"] as const;
export const EFFECT_BINDINGS = ["time", "pointer", "scroll", "intro", "scroll-velocity"] as const;
export const EFFECT_THEME_LOOKS = ["ink", "own"] as const;
export const RECIPE_SURFACES = ["marketing", "app"] as const;
export const RECIPE_WEIGHTS = ["light", "heavy"] as const;
/** The only npm packages a recipe may need (README: "allowed: [] | [\"motion\"]"). */
export const RECIPE_NEEDS = ["motion"] as const;

/** `meta.effect`: what find, info and the skill read about an effect without its source. */
export interface EffectMeta {
  kind: (typeof EFFECT_KINDS)[number];
  tier: (typeof EFFECT_TIERS)[number];
  /** GPU passes the effect alone makes (the compiler's count for a canvas holding only it). */
  passes: number;
  /** Free tags the agent filters by. */
  mood: string[];
  /** Prop → the bindings it accepts. Props that take none are left out. */
  bindable: Record<string, string[]>;
  /** Standard GLSL chunks it calls. */
  uses: string[];
  /**
   * The effect draws a different picture in a light theme (`themes` in `defineEffect`): "ink" turns light on
   * dark into ink on paper, "own" is another treatment of its own. Absent: one picture for both themes, so a
   * light-on-dark effect belongs on a surface that is dark in both.
   */
  themes?: { light: (typeof EFFECT_THEME_LOOKS)[number] };
  /**
   * Configurations that count as a lower tier in the page budget than `tier` (`budgetWhen` in `defineEffect`):
   * with these prop values, the layer costs and is limited as `as`. It still renders as `tier`.
   */
  budgetWhen?: EffectBudgetWhen[];
}

export interface EffectBudgetWhen {
  props: Record<string, number | boolean | string>;
  as: (typeof EFFECT_TIERS)[number];
}

/** `meta.recipe`. */
export interface RecipeMeta {
  surface: (typeof RECIPE_SURFACES)[number];
  /** A canvas, a loop or a pinned scene is heavy. */
  weight: (typeof RECIPE_WEIGHTS)[number];
  /** Moves on its own for more than 5 s (then it shows a pause control). */
  loops: boolean;
  /** npm packages it needs: none, or `motion`. */
  needs: (typeof RECIPE_NEEDS)[number][];
  /** Reads scroll (its beta gate then wants a story with a `scroll` flow step). Absent: decided from the source. */
  scroll?: boolean;
}

/** Authoring metadata: design-system/effects/<name>/registry-item.json or design-system/recipes/<name>/registry-item.json. */
export interface CatalogItemSource {
  name: string;
  title: string;
  /** English. Other languages go in `i18n`. */
  description: string;
  i18n?: ContentTranslations;
  dependencies?: string[];
  registryDependencies?: string[];
  files: { path: string; target: string; type: "registry:ui" | "registry:example" }[];
  meta: {
    owner: string;
    maturity: Record<string, "experimental" | "beta" | "stable" | "deprecated">;
    /** Names a page imports. Read from the source's exports when absent. */
    exports?: string[];
    client?: boolean;
    contract?: import("../registry/contract.js").ComponentContract;
    effect?: EffectMeta;
    recipe?: RecipeMeta;
  };
}

/** The folder under the design system, and under `components.dir` in a product. */
export const CATALOG_DIRS: Record<CatalogItemKind, string> = { effect: "effects", recipe: "recipes" };

/** Folders under design-system/effects that are not effects. */
const NOT_ITEMS = new Set(["std", "techniques"]);

/** Every effect's or recipe's authoring metadata, sorted by folder; none when the folder is missing. */
export function readCatalogItemSources(systemDir: string, kind: CatalogItemKind): { dir: string; src: CatalogItemSource }[] {
  const root = join(systemDir, CATALOG_DIRS[kind]);
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !NOT_ITEMS.has(d.name) && existsSync(join(root, d.name, "registry-item.json")))
    .map((d) => d.name)
    .sort()
    .map((name) => ({ dir: join(root, name), src: readJson<CatalogItemSource>(join(root, name, "registry-item.json")) }));
}

/** `film-grain` → `FilmGrain`: the layer component an effect exports. */
export const pascalCase = (name: string) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
/** `film-grain` → `filmGrain`: the definition an effect exports. */
export const camelCase = (name: string) => name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/** Names a source file exports: `export function X`, `export const X`, `export { X, Y as Z }`. Types are left out. */
export function exportedNames(code: string): string[] {
  const out = new Set<string>();
  for (const m of code.matchAll(/^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) out.add(m[1]);
  for (const m of code.matchAll(/^export\s*\{([^}]*)\}(?!\s*from)/gm)) {
    for (const part of m[1].split(",")) {
      const name = part.trim().replace(/^type\s+/, "");
      if (!name || part.trim().startsWith("type ")) continue;
      out.add(name.split(/\s+as\s+/).pop()!.trim());
    }
  }
  return [...out];
}

/** The metadata as readers use it: lists present. */
export function normalizeEffectMeta(meta: Partial<EffectMeta>): EffectMeta {
  return {
    kind: meta.kind!,
    tier: meta.tier!,
    passes: meta.passes ?? 1,
    mood: meta.mood ?? [],
    bindable: meta.bindable ?? {},
    uses: meta.uses ?? [],
    ...(meta.themes?.light ? { themes: { light: meta.themes.light } } : {}),
    ...(meta.budgetWhen?.length ? { budgetWhen: meta.budgetWhen.map((b) => ({ props: { ...b.props }, as: b.as })) } : {}),
  };
}

export function normalizeRecipeMeta(meta: Partial<RecipeMeta>): RecipeMeta {
  return { surface: meta.surface!, weight: meta.weight!, loops: meta.loops ?? false, needs: meta.needs ?? [], ...(typeof meta.scroll === "boolean" ? { scroll: meta.scroll } : {}) };
}

/** `motion@^12.0.0` → `motion`. */
const packageName = (spec: string) => {
  const at = spec.lastIndexOf("@");
  return at > 0 ? spec.slice(0, at) : spec;
};

const oneOf = <T extends string>(values: readonly T[], value: unknown): value is T => values.includes(value as T);

/**
 * What is wrong with one effect or recipe on its own: its metadata, its files and, for an effect, whether the
 * source's `defineEffect` agrees with `meta.effect`. Rules between items (dependencies, names) are the build's.
 */
export function checkCatalogItem(kind: CatalogItemKind, dir: string, src: CatalogItemSource): string[] {
  const problems: string[] = [];
  const folder = CATALOG_DIRS[kind];
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(src.name ?? "")) problems.push(`name "${src.name}" must be kebab-case`);
  if (!src.title || !src.description) problems.push("needs a title and a description");
  if (!src.i18n?.ko?.description) problems.push('needs a Korean description in "i18n": { "ko": { "description": … } }');
  if (!src.meta?.maturity || !Object.keys(src.meta.maturity).length) problems.push("meta.maturity names no implementation");

  const main = `${folder}/${src.name}.${kind === "effect" ? "ts" : "tsx"}`;
  for (const f of src.files ?? []) {
    if (!f.target.startsWith(`${folder}/`)) problems.push(`${f.path}: the target must be under ${folder}/ (it is ${f.target})`);
    if (f.type !== "registry:ui" && f.type !== "registry:example") problems.push(`${f.path}: type must be registry:ui or registry:example`);
    if (!existsSync(join(dir, f.path))) problems.push(`${f.path}: no such file`);
  }
  if (!(src.files ?? []).some((f) => f.type === "registry:ui" && f.target === main)) problems.push(`needs a registry:ui file with the target ${main}`);

  if (kind === "effect") {
    const meta = src.meta?.effect;
    if (!meta) return [...problems, "needs meta.effect"];
    if (src.dependencies?.length) problems.push(`an effect may not depend on npm packages (${src.dependencies.join(", ")}): the runtime is all it uses`);
    if (!(src.registryDependencies ?? []).includes("effects")) problems.push('registryDependencies must include "effects", the runtime');
    if (!oneOf(EFFECT_KINDS, meta.kind)) problems.push(`meta.effect.kind must be one of ${EFFECT_KINDS.join(", ")}`);
    if (!oneOf(EFFECT_TIERS, meta.tier)) problems.push(`meta.effect.tier must be one of ${EFFECT_TIERS.join(", ")}`);
    if (meta.passes !== undefined && !(Number.isInteger(meta.passes) && meta.passes >= 1)) problems.push("meta.effect.passes must be a whole number ≥ 1");
    for (const [prop, bindings] of Object.entries(meta.bindable ?? {})) {
      for (const b of bindings) if (!oneOf(EFFECT_BINDINGS, b)) problems.push(`meta.effect.bindable.${prop}: unknown binding "${b}"`);
    }
    if (meta.themes !== undefined && !oneOf(EFFECT_THEME_LOOKS, meta.themes?.light)) problems.push(`meta.effect.themes.light must be one of ${EFFECT_THEME_LOOKS.join(", ")}`);
    if (meta.budgetWhen !== undefined) {
      const rank = (t: unknown) => EFFECT_TIERS.indexOf(t as (typeof EFFECT_TIERS)[number]);
      if (!Array.isArray(meta.budgetWhen)) problems.push("meta.effect.budgetWhen must be a list of { props, as }");
      else
        for (const b of meta.budgetWhen) {
          if (!b?.props || typeof b.props !== "object" || !Object.keys(b.props).length) problems.push("meta.effect.budgetWhen: an entry names at least one prop");
          if (!oneOf(EFFECT_TIERS, b?.as) || rank(b.as) >= rank(meta.tier)) problems.push(`meta.effect.budgetWhen: "as" must be a tier lower than ${meta.tier}`);
        }
    }
    // The registry item repeats what defineEffect says, for readers without the source: they must agree.
    const file = (src.files ?? []).find((f) => f.target === main);
    if (file && existsSync(join(dir, file.path))) {
      const code = readFileSync(join(dir, file.path), "utf8");
      const said = (field: string) => new RegExp(`\\b${field}:\\s*["']([^"']+)["']`).exec(code)?.[1];
      if (said("name") !== src.name) problems.push(`${file.path}: defineEffect's name is "${said("name") ?? "?"}", the item's "${src.name}"`);
      if (said("kind") !== meta.kind) problems.push(`${file.path}: defineEffect's kind is "${said("kind") ?? "?"}", meta.effect.kind "${meta.kind}"`);
      if (said("tier") !== meta.tier) problems.push(`${file.path}: defineEffect's tier is "${said("tier") ?? "?"}", meta.effect.tier "${meta.tier}"`);
      const light = /\bthemes:\s*\{\s*light:\s*["']([^"']+)["']/.exec(code)?.[1];
      if (light !== meta.themes?.light) problems.push(`${file.path}: defineEffect's themes.light is ${light ? `"${light}"` : "not set"}, meta.effect.themes.light ${meta.themes?.light ? `"${meta.themes.light}"` : "not set"}`);
      if (/\bbudgetWhen:\s*\[/.test(code) !== !!meta.budgetWhen?.length) problems.push(`${file.path}: defineEffect and meta.effect must both have budgetWhen, or neither`);
      const exported = exportedNames(code);
      if (!exported.includes(pascalCase(src.name))) problems.push(`${file.path}: must export the layer component ${pascalCase(src.name)}`);
    }
  } else {
    const meta = src.meta?.recipe;
    if (!meta) return [...problems, "needs meta.recipe"];
    if (!oneOf(RECIPE_SURFACES, meta.surface)) problems.push(`meta.recipe.surface must be one of ${RECIPE_SURFACES.join(", ")}`);
    if (!oneOf(RECIPE_WEIGHTS, meta.weight)) problems.push(`meta.recipe.weight must be one of ${RECIPE_WEIGHTS.join(", ")}`);
    if (typeof meta.loops !== "boolean") problems.push("meta.recipe.loops must be true or false");
    if (meta.scroll !== undefined && typeof meta.scroll !== "boolean") problems.push("meta.recipe.scroll must be true or false when present");
    const needs = meta.needs ?? [];
    if (!Array.isArray(needs) || needs.some((n) => !oneOf(RECIPE_NEEDS, n))) problems.push(`meta.recipe.needs allows only [] or ["motion"] (it is ${JSON.stringify(meta.needs)})`);
    const outside = (src.dependencies ?? []).map(packageName).filter((d) => !(needs as string[]).includes(d));
    if (outside.length) problems.push(`npm dependencies outside meta.recipe.needs: ${outside.join(", ")}`);
  }
  return problems;
}
