import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { GrainGradient } from "./grain-gradient";

const effect = GrainGradient.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "g", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("grain-gradient", () => {
  it.each(["wave", "ripple", "blob", "sphere"])("compiles shape %s with the real standard chunks into one T1 pass", (shape) => {
    const plan = planTree([node({ shape })], env);
    expect(plan).toMatchObject({ tier: "T1", warnings: [] });
    expect(plan.passes).toHaveLength(1);
    // The shape is a constant in the source, so the GLSL compiler drops the other shapes.
    expect(plan.passes[0].fragment).toMatch(new RegExp(`const int l0_p_shape = ${["wave", "ripple", "blob", "sphere"].indexOf(shape)};`));
  });

  it("recompiles for a new shape but not for steps, softness or grain", () => {
    const base = planTree([node()], env).key;
    expect(planTree([node({ shape: "sphere" })], env).key).not.toBe(base);
    expect(planTree([node({ steps: 3, softness: 1, grain: 0.1 })], env).key).toBe(base);
  });
});
