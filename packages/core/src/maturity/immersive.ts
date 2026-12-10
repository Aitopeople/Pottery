import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { coreMessages } from "../i18n/index.js";
import { readJson } from "../util.js";
import { specSections, type Maturity } from "./gates.js";

/**
 * Maturity gates for catalog effects (`design-system/effects/<name>/`) and recipes
 * (`design-system/recipes/<name>/`), from MATURITY.md. Unlike a component, an effect or a recipe may not
 * even be experimental without its experimental gates: it moves on its own, so the spec, the immersive
 * story (which verify's filmstrip and effect checks run on) and the reduced-motion story come first.
 */
export type ImmersiveKind = "effect" | "recipe";
export type ImmersiveGateId = "spec" | "immersive-story" | "reduced-motion-story" | "scroll-story" | "when-not-to-use" | "tier";
/** The level a gate is required for. */
export type GateLevel = "experimental" | "beta";

export const IMMERSIVE_GATES: Record<ImmersiveGateId, GateLevel> = {
  spec: "experimental",
  "immersive-story": "experimental",
  "reduced-motion-story": "experimental",
  "scroll-story": "beta",
  "when-not-to-use": "beta",
  tier: "beta",
};

export interface ImmersiveGateResult {
  gate: ImmersiveGateId;
  level: GateLevel;
  ok: boolean;
  problems: string[];
}

export interface ImmersiveGates {
  kind: ImmersiveKind;
  name: string;
  implementation: string;
  maturity: Maturity;
  /** Recipes only: the source reads scroll, so beta needs a story with a `scroll` flow step. */
  readsScroll?: boolean;
  gates: ImmersiveGateResult[];
  /** Every gate passes, beta's included. */
  ready: boolean;
  /** A gate required at its marked level fails: what CI fails on. Experimental counts. */
  blocking: boolean;
}

/** What registry-item.json of an effect or recipe holds that the gates read (design-system/effects/README.md). */
export interface ImmersiveSource {
  name: string;
  files: { path: string; target: string; type: string }[];
  meta: {
    maturity: Record<string, string>;
    effect?: { tier?: unknown };
    recipe?: Record<string, unknown>;
  };
}

/** Spec file names per kind, English then Korean. */
export const IMMERSIVE_SPECS: Record<ImmersiveKind, { en: string; ko: string }> = {
  effect: { en: "effect.md", ko: "effect.ko.md" },
  recipe: { en: "recipe.md", ko: "recipe.ko.md" },
};

/** "When not to use" headings: `## When not to use` (or "… it") and `## 쓰지 않을 때` (or 사용하지 않을 때, 쓰지 말아야 할 때). */
const WHEN_NOT = { en: /^when not to use\b/i, ko: /^(?:쓰지|사용하지)\s*(?:않|말)/ };

const TAGGED_IMMERSIVE = /\btags\s*:\s*\[[^\]]*["']immersive["']/;
const REDUCED_STORY = /^export\s+const\s+([A-Za-z0-9_]*ReducedMotion)\b/m;
const SETS_REDUCE = /data-motion["']?\s*[:=]\s*\{?\s*["'`]reduce["'`]/;
const TIERS = new Set(["T0", "T1", "T2", "T3"]);

/**
 * A recipe reads scroll when its own source drives anything from the scroll position: a scroll scene,
 * CSS scroll or view timelines, Motion's scroll and in-view hooks, scroll events, `scrollY`, or an
 * effect `scroll` binding. Imports from the motion base do not count (usePlayback only pauses).
 */
const READS_SCROLL =
  /\b(?:ScrollScene|SceneLayer|useScroll|useInView|whileInView|scrollY|pageYOffset|scrollTimeline|viewTimeline)\b|(?:scroll|view)-timeline|animation-timeline|addEventListener\(\s*["']scroll["']|\bbind\s*:\s*["']scroll["']/;

/** `export const Name = …` blocks of a stories file, each up to the next export. */
export function storyBlocks(code: string): Map<string, string> {
  const out = new Map<string, string>();
  const matches = [...code.matchAll(/^export\s+const\s+([A-Za-z0-9_]+)/gm)];
  matches.forEach((m, i) => out.set(m[1], code.slice(m.index, matches[i + 1]?.index ?? code.length)));
  return out;
}

/** A story whose `flow` has a `{ scroll: … }` step. */
const hasScrollStep = (block: string) => /\bflow\s*:/.test(block) && /\{\s*scroll\s*:/.test(block);

/** Every effect and recipe folder with a registry-item.json, sorted by kind then name. */
export function loadImmersive(systemDir: string): { kind: ImmersiveKind; dir: string; src: ImmersiveSource }[] {
  const out: { kind: ImmersiveKind; dir: string; src: ImmersiveSource }[] = [];
  for (const [kind, folder] of [["effect", "effects"], ["recipe", "recipes"]] as const) {
    const root = join(systemDir, folder);
    if (!existsSync(root)) continue;
    for (const d of readdirSync(root, { withFileTypes: true })) {
      const item = join(root, d.name, "registry-item.json");
      if (d.isDirectory() && existsSync(item)) out.push({ kind, dir: join(root, d.name), src: readJson<ImmersiveSource>(item) });
    }
  }
  return out.sort((a, b) => a.kind.localeCompare(b.kind) || a.src.name.localeCompare(b.src.name));
}

export function checkImmersive(kind: ImmersiveKind, dir: string, src: ImmersiveSource, impl: string): ImmersiveGates {
  const m = coreMessages().maturity;
  const maturity = src.meta.maturity[impl] as Maturity;
  const read = (file: string) => readFileSync(join(dir, file), "utf8").replace(/\r\n/g, "\n");
  const sources = src.files.filter((f) => f.type === "registry:ui" && existsSync(join(dir, f.path))).map((f) => ({ file: f.path, code: read(f.path) }));
  const problems: Record<ImmersiveGateId, string[]> = { spec: [], "immersive-story": [], "reduced-motion-story": [], "scroll-story": [], "when-not-to-use": [], tier: [] };

  // spec pair, and its "when not to use" section
  const specs = IMMERSIVE_SPECS[kind];
  for (const lang of ["en", "ko"] as const) {
    const file = specs[lang];
    if (!existsSync(join(dir, file))) {
      problems.spec.push(m.missingFile(file));
      continue;
    }
    const sections = specSections(read(file));
    const heading = [...sections.keys()].find((h) => WHEN_NOT[lang].test(h));
    if (heading === undefined || !sections.get(heading)!.trim()) problems["when-not-to-use"].push(m.missingWhenNot(file, lang === "en" ? "When not to use" : "쓰지 않을 때"));
  }

  // stories
  const storyFile = src.files.find((f) => f.type === "registry:example")?.path ?? `${src.name}.stories.tsx`;
  const stories = existsSync(join(dir, storyFile)) ? read(storyFile) : undefined;
  // `meta.recipe.scroll` decides when the item says; otherwise the source does.
  const declared = (src.meta as { recipe?: { scroll?: unknown } } | undefined)?.recipe?.scroll;
  const readsScroll = kind === "recipe" ? (typeof declared === "boolean" ? declared : sources.some((s) => READS_SCROLL.test(s.code))) : undefined;
  if (stories === undefined) {
    problems["immersive-story"].push(m.missingStories);
    problems["reduced-motion-story"].push(m.missingStories);
    if (readsScroll) problems["scroll-story"].push(m.missingStories);
  } else {
    if (!TAGGED_IMMERSIVE.test(stories)) problems["immersive-story"].push(m.notTaggedImmersive(storyFile));
    if (!REDUCED_STORY.test(stories)) problems["reduced-motion-story"].push(m.missingReducedStory(storyFile));
    else if (!SETS_REDUCE.test(stories)) problems["reduced-motion-story"].push(m.reducedStoryNotReduced(storyFile));
    if (readsScroll && ![...storyBlocks(stories).values()].some(hasScrollStep)) problems["scroll-story"].push(m.missingScrollStory(storyFile));
  }

  // tier: what defineEffect declares and what the metadata says
  if (kind === "effect") {
    const declared = src.meta.effect?.tier;
    if (typeof declared !== "string" || !TIERS.has(declared)) problems.tier.push(m.badMetaTier);
    const inSource = sources.flatMap((s) => [...s.code.matchAll(/\btier\s*:\s*["'](T\d)["']/g)].map((x) => ({ file: s.file, tier: x[1] })));
    if (!inSource.length) problems.tier.push(m.noSourceTier(sources.map((s) => s.file).join(", ") || `${src.name}.ts`));
    for (const s of inSource) {
      if (typeof declared === "string" && TIERS.has(declared) && s.tier !== declared) problems.tier.push(m.tierMismatch(s.file, s.tier, declared));
    }
  }

  const gates: ImmersiveGateResult[] = (Object.keys(IMMERSIVE_GATES) as ImmersiveGateId[])
    .filter((g) => (g === "tier" ? kind === "effect" : g === "scroll-story" ? kind === "recipe" : true))
    .map((gate) => ({ gate, level: IMMERSIVE_GATES[gate], ok: !problems[gate].length, problems: problems[gate] }));
  const required = (g: ImmersiveGateResult) =>
    maturity === "experimental" ? g.level === "experimental" : maturity === "beta" || maturity === "stable";
  return {
    kind,
    name: src.name,
    implementation: impl,
    maturity,
    ...(readsScroll === undefined ? {} : { readsScroll }),
    gates,
    ready: gates.every((g) => g.ok),
    blocking: gates.some((g) => !g.ok && required(g)),
  };
}
