import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { ShapeRoundedBox } from "@/components/ui/effects/shape-rounded-box";
import { FlutedGlass } from "./fluted-glass";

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
const below = { effect: { ...def(FlutedGlass), name: "below", kind: "generator", tier: "T1", props: {}, uses: [], extra: {}, cpu: undefined, preprocess: undefined, glsl: "vec4 effect(Ctx c) { return vec4(c.uv, 0.5, 1.0); }" } };

describe("fluted-glass", () => {
  it("compiles with the real standard chunks: what is below renders to a texture, the glass reads it", () => {
    const { plan, fragment } = screen([node("b", below), node("g", FlutedGlass)]);
    expect(plan).toMatchObject({ tier: "T2", warnings: [] });
    expect(plan.passes).toHaveLength(2);
    expect(plan.passes[1].inputs).toHaveLength(1);
    expect(fragment).toContain("l1_effect(");
  });

  it("can be masked to a shape at no extra pass, and changes size, angle and refraction without recompiling", () => {
    const box = node("box", ShapeRoundedBox, {}, { visible: false });
    const masked = planTree([box, node("b", below), node("g", FlutedGlass, {}, { mask: "box" })], env);
    expect(masked.passes).toHaveLength(2);
    expect(planTree([box, node("b", below), node("g", FlutedGlass, { size: 80, angle: 90, refraction: 1.5, dispersion: 0.3 }, { mask: "box" })], env).key).toBe(masked.key);
  });
});
