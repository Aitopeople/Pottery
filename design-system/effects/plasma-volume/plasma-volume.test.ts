import { describe, expect, it } from "vitest";
import { defineEffect, planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { PlasmaVolume } from "./plasma-volume";

const effect = PlasmaVolume.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}, e: EffectDefinition = effect): LayerNode => ({ id: "p", effect: e, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("plasma-volume", () => {
  it("compiles with the real standard chunks as a half-resolution T2 field", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T2", animated: true, warnings: [] });
    expect(plan.passes.map((p) => p.scale)).toEqual([0.5, 1]);
  });

  it("marches 40 steps, within T2's 64 and over T1's 24", () => {
    expect(effect.glsl).toMatch(/const int STEPS = 40;/);
    const asT1 = defineEffect({ ...effect, name: "plasma-volume-t1", tier: "T1" } as Parameters<typeof defineEffect>[0]) as unknown as EffectDefinition;
    const costly = (e?: EffectDefinition) => planTree([node({}, e)], env).warnings.filter((w) => w.cost).map((w) => w.message);
    expect(costly()).toEqual([]);
    expect(costly(asT1)).toEqual([expect.stringContaining("40 steps")]);
  });

  it("declares the ink theme", () => {
    expect(effect.themes).toEqual({ light: "ink" });
  });
});
