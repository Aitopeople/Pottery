import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type FrameInfo, type LayerNode } from "@/lib/effects";
import { CursorLight } from "./cursor-light";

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
const cpu = def(CursorLight).cpu!;
const props = { color: "--color-primary-subtle", radius: 240, strength: 0.8, follow: true, position: [0.5, 0.6], idle: 0 };
const light = (out: Record<string, unknown>) => out.light as [number, number, number];

describe("cursor-light", () => {
  it("compiles with the real standard chunks into one T1 pass", () => {
    const { plan } = screen([node("l", CursorLight)]);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
  });

  it("is off without a pointer (touch, reduced motion) unless it has an idle strength", () => {
    expect(light(cpu(props, frame(), {}))[2]).toBe(0);
    const idle = light(cpu({ ...props, idle: 0.5 }, frame(), {}));
    expect(idle[0]).toBe(0.5);
    expect(idle[1]).toBe(0.6);
    expect(idle[2]).toBeCloseTo(0.4, 6);
  });

  it("fades in on the pointer by time, not by frames, and stays where the pointer left while fading out", () => {
    const fast: Record<string, unknown> = {};
    const slow: Record<string, unknown> = {};
    let a: [number, number, number] = [0, 0, 0];
    let b: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < 24; i++) a = light(cpu(props, frame({ dt: 1000 / 120, pointer: [0.2, 0.3] }), fast));
    for (let i = 0; i < 12; i++) b = light(cpu(props, frame({ dt: 1000 / 60, pointer: [0.2, 0.3] }), slow));
    expect(a[2]).toBeCloseTo(b[2], 5);
    expect(a[2]).toBeGreaterThan(0.4);
    const out = light(cpu(props, frame({ dt: 100 }), fast));
    expect(out[2]).toBeLessThan(a[2]);
    expect(out[2]).toBeGreaterThan(0);
  });

  it("holds still at position with follow off", () => {
    expect(light(cpu({ ...props, follow: false }, frame({ pointer: [0.2, 0.3] }), {}))).toEqual([0.5, 0.6, 0.8]);
  });
});
