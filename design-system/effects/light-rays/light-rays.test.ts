import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { LightRays } from "./light-rays";

const effect = LightRays.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "r", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("light-rays", () => {
  it("compiles with the real standard chunks into one T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
  });

  it("sends origin as a vec2 and accepts it bound to the pointer on both axes", () => {
    const plan = planTree([node({ origin: { bind: "pointer", axis: "xy", to: [0, 1] }, intensity: { bind: "scroll", to: [0.2, 1.6] } })], env);
    expect(plan.passes[0].block.fields).toContainEqual(expect.objectContaining({ name: "l0_p_origin", type: "vec2" }));
    expect(plan.key).toBe(planTree([node()], env).key);
  });

  it("declares the ink theme", () => {
    expect(effect.themes).toEqual({ light: "ink" });
  });
});
