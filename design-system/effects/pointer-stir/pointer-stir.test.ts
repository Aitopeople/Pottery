import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type FrameInfo, type LayerNode } from "@/lib/effects";
import { PointerStir } from "./pointer-stir";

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
const frame = (over: Partial<FrameInfo> = {}): FrameInfo => ({ time: 0, dt: 16, res: [400, 200], aspect: 2, pointer: [-1, -1], progress: 0, reveal: 1, dark: 0, ...over }) as FrameInfo;
const below = { effect: { ...def(PointerStir), name: "below", kind: "generator", tier: "T1", props: {}, uses: [], extra: {}, cpu: undefined, preprocess: undefined, glsl: "vec4 effect(Ctx c) { return vec4(c.uv, 0.5, 1.0); }" } };
const cpu = def(PointerStir).cpu!;
const props = { radius: 90, strength: 0.6, swirl: 0.35, life: 900 };

describe("pointer-stir", () => {
  it("compiles with the real standard chunks: a warp folded into the screen pass above what it moves", () => {
    const { plan, fragment } = screen([node("b", below), node("s", PointerStir)]);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].block.fields).toContainEqual(expect.objectContaining({ name: "l1_x_points", type: "vec4", count: 16 }));
    expect(fragment).toContain("l1_effect(");
  });

  it("records the pointer's path in its layer state and sends nothing without a pointer", () => {
    const state: Record<string, unknown> = {};
    expect(cpu(props, frame(), state)).toMatchObject({ count: 0 });
    cpu(props, frame({ pointer: [0.1, 0.5] }), state);
    const out = cpu(props, frame({ pointer: [0.3, 0.5] }), state) as { count: number; points: number[][] };
    expect(out.count).toBe(7);
    expect(out.points.slice(0, 7).map(([x]) => x)).toEqual([120, 100, 88, 76, 64, 52, 40]);
    expect(out.points[0]).toEqual([120, 100, 0, 0]);
    expect(out.points).toHaveLength(16);
  });
});
