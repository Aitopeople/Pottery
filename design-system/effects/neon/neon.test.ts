import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { ShapeRing } from "@/components/ui/effects/shape-ring";
import { TextMask } from "@/components/ui/effects/text-mask";
import { Neon } from "./neon";

const def = (layer: unknown) => (layer as { effect: EffectDefinition }).effect;
const node = (id: string, layer: unknown, props: Record<string, unknown> = {}, common: Partial<LayerNode["common"]> = {}): LayerNode => ({
  id,
  effect: def(layer),
  props,
  common: { blend: "normal", opacity: 1, visible: true, ...common },
});
const env: CompileEnv = { coarse: false, floatTargets: true };
const screen = (layers: LayerNode[]) => {
  const plan = planTree(layers, env);
  return { plan, fragment: plan.passes[plan.passes.length - 1].fragment };
};

describe("neon", () => {
  it("compiles with the real standard chunks into one T1 pass with the shape it follows", () => {
    const { plan, fragment } = screen([node("t", TextMask, {}, { visible: false }), node("n", Neon, { shape: "t" })]);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(fragment).toContain("float l1_p_shape(Ctx c) { return l0_effect(c); }");
  });

  it("follows any shape, and changes color, width, glow and flicker without recompiling", () => {
    const ring = node("r", ShapeRing, {}, { visible: false });
    const a = planTree([ring, node("n", Neon, { shape: "r" })], env);
    expect(a.passes).toHaveLength(1);
    expect(planTree([ring, node("n", Neon, { shape: "r", color: "--color-graphic-2", width: 0, glow: 40, flicker: 0 })], env).key).toBe(a.key);
  });

  it("draws nothing without a shape (its distance is 1e5)", () => {
    expect(screen([node("n", Neon)]).fragment).toContain("float l0_p_shape(Ctx c) { return 1e5; }");
  });
});
