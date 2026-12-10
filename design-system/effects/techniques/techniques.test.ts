import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { defineEffect, planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { STD } from "../../components/effects/std/index";
import { BACKDROP, buildSketch, CARD_NAMES, cardFiles, codeOnly, readCards, SECTIONS, TECHNIQUES_DIR, type Card } from "./cards";

/**
 * Every technique card's sketch is a working effect: built with `defineEffect` from the card's own blocks and
 * compiled by `planTree` with the real standard chunks, with no warnings. The English and Korean cards share
 * their sections and their code. `techniques.slow.test.ts` renders the same sketches in a browser.
 */

const cards = readCards();
const common = { blend: "normal" as const, opacity: 1, visible: true };
const node = (id: string, effect: EffectDefinition): LayerNode => ({ id, effect, props: {}, common });
const backdrop = defineEffect(BACKDROP as never) as unknown as EffectDefinition;

describe("technique cards", () => {
  it("are all listed, in both languages", () => {
    const want = CARD_NAMES.flatMap((n) => [`${n}.md`, `${n}.ko.md`]).sort();
    expect(cardFiles().sort()).toEqual(want);
  });

  it.each(["README.md", "README.ko.md"])("are all linked from %s", (readme) => {
    const text = readFileSync(join(TECHNIQUES_DIR, readme), "utf8");
    const suffix = readme === "README.md" ? ".md" : ".ko.md";
    for (const name of CARD_NAMES) expect(text, name).toContain(`](${name}${suffix})`);
  });
});

describe.each(cards.map((c) => [`${c.name} (${c.lang})`, c] as [string, Card]))("card %s", (_, card) => {
  it("has the card sections in order", () => {
    expect(card.headings).toEqual(SECTIONS[card.lang]);
  });

  it("builds a sketch whose uses are standard chunks", () => {
    const def = buildSketch(card, defineEffect as never) as unknown as EffectDefinition;
    expect(def.uses.length).toBeGreaterThan(0);
    for (const id of def.uses) expect(Object.keys(STD), id).toContain(id);
  });

  it("compiles with the real chunks and no warnings", () => {
    const def = buildSketch(card, defineEffect as never) as unknown as EffectDefinition;
    const layers = def.kind === "generator" ? [node("sketch", def)] : [node("below", backdrop), node("sketch", def)];
    for (const coarse of [false, true]) {
      const plan = planTree(layers, { coarse, floatTargets: true });
      expect(plan.warnings).toEqual([]);
      expect(plan.tier).toBe(def.tier);
      expect(plan.passes.length).toBe(def.tier === "T2" && def.kind === "generator" ? 2 : 1);
    }
  });

  if (card.lang === "ko")
    it("has the same code as the English card", () => {
      const en = cards.find((c) => c.name === card.name && c.lang === "en")!;
      expect(codeOnly(card.spec)).toBe(codeOnly(en.spec));
      expect(codeOnly(card.glsl)).toBe(codeOnly(en.glsl));
    });
});
