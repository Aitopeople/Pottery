import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { LightTrails } from "./light-trails";

const effect = LightTrails.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({
  id: "a", effect, props, common: { blend: "normal", opacity: 1, visible: true },
});
const env = { coarse: false, floatTargets: true };
const plan = (props = {}) => planTree([node(props)], env);

describe("light-trails", () => {
  it("keeps a single pass and a fixed search independent of the number of paths", () => {
    const base = plan();
    expect(base).toMatchObject({ tier: "T1", warnings: [], activity: { time: true } });
    expect(base.passes).toHaveLength(1);
    expect(effect.glsl).toMatch(/i < 2;/);
    expect(plan({ count: 24, colors: ["--color-info"] }).key).toBe(base.key);
    expect(planTree([node({ count: 3 })], { coarse: true, floatTargets: false }).warnings).toEqual([]);
  });

  it("stops the clock at zero speed and still accepts a bound position", () => {
    const still = plan({ speed: 0 });
    const bound = plan({ speed: 0, progress: { bind: "scroll", to: [0, 1] } });
    expect(still.activity?.time).toBe(false);
    expect(bound.activity?.time).toBe(false);
    expect(bound.animated).toBe(true);
    expect(bound.key).toBe(still.key);
  });
});
