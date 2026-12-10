import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { LineWaves } from "./line-waves";

const effect = LineWaves.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "w", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("line-waves", () => {
  it("compiles with the real standard chunks into one full-resolution T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].scale).toBe(1);
  });

  it("loops over at most 12 lines, gated by count, so changing the count does not recompile", () => {
    expect(effect.glsl).toMatch(/for \(int i = 0; i < 12; i\+\+\)/);
    const a = planTree([node()], env).key;
    expect(planTree([node({ count: 12, glow: 2, width: 3, colors: ["--color-primary"] })], env).key).toBe(a);
    expect(planTree([node({ count: 1 })], env).key).toBe(a);
  });

  it("takes bindings on amplitude, spread and glow without changing the program", () => {
    const a = planTree([node()], env).key;
    const bound = planTree([node({ amplitude: { bind: "pointer", axis: "y", to: [0.2, 1] }, spread: { bind: "intro", to: [0, 0.35] }, glow: { bind: "scroll", to: [0.2, 1.2] } })], env);
    expect(bound.key).toBe(a);
  });

  it("declares the ink theme and draws by c.dark", () => {
    expect(effect.themes).toEqual({ light: "ink" });
    expect(effect.glsl).toMatch(/c\.dark/);
  });
});
