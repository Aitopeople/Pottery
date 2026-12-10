/**
 * Reads the technique cards (`<name>.md`, `<name>.ko.md`) for their tests. Each card's sketch section holds two
 * fenced blocks: a `ts` block with a `defineEffect({ … })` call whose `glsl` is the identifier `SKETCH`, and the
 * `glsl` block it names. The tests build the effect from exactly those blocks, so a card cannot show code that
 * does not compile. The `ts` block is plain JavaScript (no type annotations) so it can be evaluated as is.
 * Not installed with the cards; no `@/` imports, so the slow tests can bundle it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const TECHNIQUES_DIR = import.meta.dirname;

/** The cards, in the order the README lists them. */
export const CARD_NAMES = [
  "idw-points",
  "fbm",
  "domain-warp",
  "ribbons",
  "polar-rays",
  "metaballs",
  "hash-cells",
  "curve-glow",
  "sdf-ops",
  "palettes",
  "tri-warp",
  "volumetric",
  "halftone-dither",
  "reveal-masks",
] as const;
export type CardName = (typeof CARD_NAMES)[number];
export type Lang = "en" | "ko";

/** Every card has these sections, in this order, in both languages. */
export const SECTIONS: Record<Lang, string[]> = {
  en: ["What it draws", "The idea", "Sketch", "Parameters", "Cost", "Common mistakes", "Combining", "Sources"],
  ko: ["그리는 것", "원리", "스케치", "파라미터", "비용", "흔한 실수", "조합", "출처"],
};

export interface Card {
  name: CardName;
  lang: Lang;
  file: string;
  text: string;
  /** `## ` headings in order. */
  headings: string[];
  /** The `defineEffect({ … })` call, with `glsl: SKETCH`. */
  spec: string;
  /** The GLSL `SKETCH` stands for. */
  glsl: string;
}

const fence = (body: string, lang: string): string[] =>
  [...body.matchAll(new RegExp("^```" + lang + "\\n([\\s\\S]*?)^```", "gm"))].map((m) => m[1]);

export function readCard(name: CardName, lang: Lang): Card {
  const file = join(TECHNIQUES_DIR, lang === "en" ? `${name}.md` : `${name}.ko.md`);
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const headings = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  const sketchHeading = `## ${SECTIONS[lang][2]}`;
  const start = text.indexOf(`\n${sketchHeading}\n`);
  if (start < 0) throw new Error(`${file}: no "${sketchHeading}" section`);
  const rest = text.slice(start + sketchHeading.length + 2);
  const section = rest.slice(0, rest.search(/^## /m) >= 0 ? rest.search(/^## /m) : undefined);
  const [spec] = fence(section, "ts");
  const [glsl] = fence(section, "glsl");
  if (!spec || !glsl) throw new Error(`${file}: the sketch section needs a ts block and a glsl block`);
  if (!/glsl:\s*SKETCH\b/.test(spec)) throw new Error(`${file}: the ts block must say glsl: SKETCH`);
  return { name, lang, file, text, headings, spec, glsl };
}

export function readCards(): Card[] {
  return CARD_NAMES.flatMap((name) => [readCard(name, "en"), readCard(name, "ko")]);
}

/** Markdown files in the folder, to catch a card that is not in CARD_NAMES. */
export function cardFiles(): string[] {
  return readdirSync(TECHNIQUES_DIR).filter((f) => f.endsWith(".md") && !f.startsWith("README"));
}

/** Builds the card's effect with the given `defineEffect` (the module's in Node, the bundled one in a page). */
export function buildSketch<T>(card: Pick<Card, "spec" | "glsl">, defineEffect: (spec: never) => T): T {
  return new Function("defineEffect", "SKETCH", `"use strict"; return (${card.spec});`)(defineEffect, card.glsl) as T;
}

/** Code with comments and blank space removed: the English and Korean sketches must agree on it. */
export function codeOnly(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * What pointwise sketches are drawn over in the tests: a two-token gradient with a little structure, so a mask or
 * a tone change shows.
 */
export const BACKDROP = {
  name: "technique-backdrop",
  kind: "generator",
  tier: "T1",
  description: { en: "Test backdrop", ko: "테스트 배경" },
  props: { colors: { type: "colors", default: ["--color-primary", "--color-info"], min: 2, max: 2 } },
  uses: ["color.oklab"],
  glsl: `vec4 effect(Ctx c) {
  float t = c.uv.x * 0.7 + 0.3 * c.uv.y + 0.1 * sin(c.uv.y * 9.0);
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, t)), 1.0);
}`,
} as const;
