import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { ShapeCapsule } from "./shape-capsule";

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

describe("shape-capsule", () => {
  it("compiles with the real standard chunks into one static T1 pass, alone or as a mask", () => {
    const alone = screen([node("s", ShapeCapsule)]);
    expect(alone.plan).toMatchObject({ tier: "T1", animated: false, warnings: [] });
    expect(alone.plan.passes).toHaveLength(1);
    const masked = screen([node("s", ShapeCapsule, {}, { visible: false }), node("g", ShapeCapsule, { from: [20, 20], to: [200, 60], radius: 12, units: "px" }, { mask: "s" })]);
    expect(masked.plan.passes).toHaveLength(1);
  });

  it("changes position, size and units without recompiling", () => {
    const a = planTree([node("s", ShapeCapsule)], env).key;
    expect(planTree([node("s", ShapeCapsule, { from: [20, 20], to: [200, 60], radius: 12, units: "px" })], env).key).toBe(a);
    expect(planTree([node("s", ShapeCapsule, { units: "anchor" })], env).key).toBe(a);
  });

  it("combines with another shape through `with`, which is part of the structure", () => {
    const other = node("o", ShapeCapsule, { from: [20, 20], to: [200, 60], radius: 12, units: "px" }, { visible: false });
    const joined = screen([other, node("s", ShapeCapsule, { with: "o", smooth: 24 })]);
    expect(joined.plan.passes).toHaveLength(1);
    expect(joined.fragment).toContain("float l1_p_with(Ctx c) { return l0_effect(c); }");
    expect(joined.plan.key).not.toBe(planTree([other, node("s", ShapeCapsule)], env).key);
  });

  it("is placed by an anchor's box through its preprocess step, and only in anchor units", () => {
    const pre = def(ShapeCapsule).preprocess!;
    expect(pre.textures).toEqual([]);
    const container = document.createElement("div");
    expect(pre.measure({ layer: "s", props: { units: "uv" }, container })?.extra).toEqual({ frame: [0, 0, 0, 0] });
  });
});
