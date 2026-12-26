import { describe, expect, it } from "vitest";
import { defineEffect, planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { AuroraVolume } from "./aurora-volume";

const effect = AuroraVolume.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}, e: EffectDefinition = effect): LayerNode => ({ id: "a", effect: e, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("aurora-volume", () => {
  it("compiles with the real standard chunks as a half-resolution T2 field", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T2", animated: true, warnings: [] });
    expect(plan.passes.map((p) => p.scale)).toEqual([0.5, 1]);
  });

  it("needs T2: 20 steps over two curtains are past what T1 is meant to run", () => {
    const asT1 = defineEffect({ ...effect, name: "aurora-volume-t1", tier: "T1" } as Parameters<typeof defineEffect>[0]) as unknown as EffectDefinition;
    const costly = (e?: EffectDefinition) => planTree([node({}, e)], env).warnings.filter((w) => w.cost).map((w) => w.message);
    expect(costly()).toEqual([]);
    expect(costly(asT1)).toEqual([expect.stringContaining("40 steps")]);
  });

  it("is light in a dark theme and ink in a light one", () => {
    expect(effect.lit).toBe(true);
    expect(effect.themes).toEqual({ light: "ink" });
    expect(effect.glsl).toMatch(/c\.dark/);
  });

  it("takes bindings without changing the program", () => {
    const base = planTree([node()], env).key;
    const bound = planTree([node({ folds: { bind: "pointer", axis: "x", to: [0.3, 1] }, height: { bind: "intro", to: [0.1, 0.6] }, brightness: { bind: "scroll", to: [0.5, 1] } })], env);
    expect(bound.key).toBe(base);
  });
});
