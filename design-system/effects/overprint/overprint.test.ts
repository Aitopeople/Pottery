import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { Overprint } from "./overprint";

const effect = Overprint.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "p", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("overprint", () => {
  it("compiles with the real standard chunks into one full-resolution T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].scale).toBe(1);
    expect(effect.glsl).not.toMatch(/c\.time|c\.pointer/);
  });

  it("takes scroll and intro on the second plate and its slip without changing the program", () => {
    const a = planTree([node()], env).key;
    const bound = node({ second: { bind: "scroll", to: [0, 1] }, slip: { bind: "scroll", to: [22, 5] } });
    expect(planTree([bound], env).key).toBe(a);
    expect(planTree([node({ colors: ["--color-danger", "--color-info"], size: 16 })], env).key).toBe(a);
  });

  it("leaves the paper to the page and mixes the overlap by theme", () => {
    expect(effect.glsl).toMatch(/sun \+ land - overlap/);
    expect(effect.glsl).toMatch(/c\.dark/);
    expect(effect.themes).toEqual({ light: "own" });
  });
});
