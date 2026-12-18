import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type FrameInfo, type LayerNode } from "@/lib/effects";
import { Trail } from "./trail";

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
const below = { effect: { ...def(Trail), name: "below", kind: "generator", tier: "T1", props: {}, uses: [], extra: {}, cpu: undefined, preprocess: undefined, glsl: "vec4 effect(Ctx c) { return vec4(c.uv, 0.5, 1.0); }" } };
const cpu = def(Trail).cpu!;
const props = { color: "--color-primary", width: 28, fade: 700, softness: 0.6 };

describe("trail", () => {
  it("compiles with the real standard chunks: what is below as a texture, the trail's ping-pong pass, the screen", () => {
    const { plan } = screen([node("b", below), node("t", Trail)]);
    expect(plan).toMatchObject({ tier: "T2", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(3);
    expect(plan.passes.flatMap((p) => p.inputs.map((i) => i.from))).toContainEqual(expect.stringMatching(/^prev:/));
  });

  it("fades by exp(-dt/τ), the same over a second at any frame rate", () => {
    const at = (dt: number) => cpu(props, frame({ dt }), {}).decay as number;
    expect(at(1000 / 120) ** 120).toBeCloseTo(at(1000 / 30) ** 30, 6);
    expect(at(700)).toBeCloseTo(Math.exp(-1), 6);
  });

  it("paints the segment from the last pointer position to this one, and nothing without a pointer", () => {
    const state: Record<string, unknown> = {};
    expect(cpu(props, frame(), state)).toMatchObject({ on: 0 });
    expect(cpu(props, frame({ pointer: [0.1, 0.5] }), state)).toMatchObject({ on: 0 });
    expect(cpu(props, frame({ pointer: [0.2, 0.5] }), state)).toMatchObject({ on: 1, segment: [40, 100, 80, 100] });
    expect(cpu(props, frame({ pointer: [0.2, 0.5] }), state)).toMatchObject({ on: 0 });
    expect(cpu(props, frame({ pointer: [0.2, 0.5], dt: 3600 }), state)).toMatchObject({ on: 0, decay: 0 });
    expect(cpu(props, frame(), state)).toMatchObject({ on: 0 });
    expect(cpu(props, frame({ pointer: [0.9, 0.5] }), state)).toMatchObject({ on: 0 });
  });
});
