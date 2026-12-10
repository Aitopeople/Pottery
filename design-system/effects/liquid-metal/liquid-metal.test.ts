import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { ShapeCircle } from "@/components/ui/effects/shape-circle";
import { SvgMask } from "@/components/ui/effects/svg-mask";
import { LiquidMetal } from "./liquid-metal";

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

describe("liquid-metal", () => {
  it("compiles with the real standard chunks into a half-resolution T2 field and the screen pass", () => {
    const { plan } = screen([node("logo", SvgMask, {}, { visible: false }), node("m", LiquidMetal, { shape: "logo" }, { mask: "logo" })]);
    expect(plan).toMatchObject({ tier: "T2", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(2);
    expect(plan.passes[0].scale).toBe(0.5);
    // The field pass samples the logo's field texture; the full-resolution mask on the screen pass does too.
    expect(plan.passes[0].inputs).toContainEqual({ sampler: "l0_t_field", from: "pre:logo:field" });
    expect(plan.passes[1].inputs).toContainEqual({ sampler: "l0_t_field", from: "pre:logo:field" });
  });

  it("reads the svg's edge gradient, and makes a bevel from the distance of a shape without one", () => {
    expect(screen([node("logo", SvgMask, {}, { visible: false }), node("m", LiquidMetal, { shape: "logo" })]).plan.passes[0].fragment).toContain("float l1_p_shape_edge(Ctx c) { return l0_edge(c); }");
    expect(screen([node("d", ShapeCircle, {}, { visible: false }), node("m", LiquidMetal, { shape: "d" })]).plan.passes[0].fragment).toContain("float l1_p_shape_edge(Ctx c) { return -1.0; }");
  });

  it("changes stops, repetition, angle and speed without recompiling", () => {
    const d = node("d", ShapeCircle, {}, { visible: false });
    const a = planTree([d, node("m", LiquidMetal, { shape: "d" })], env).key;
    const stops = [
      { color: "--color-primary", at: 0 },
      { color: "--color-graphic-2", at: 1 },
    ];
    expect(planTree([d, node("m", LiquidMetal, { shape: "d", stops, repetition: 6, angle: -20, speed: 1 })], env).key).toBe(a);
  });
});
