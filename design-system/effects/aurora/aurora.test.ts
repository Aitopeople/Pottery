import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { Aurora } from "./aurora";

const effect = Aurora.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "a", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("aurora", () => {
  it("compiles with the real standard chunks into one T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
  });

  it("declares the ink theme and draws by c.dark, so a theme change needs no recompile", () => {
    expect(effect.themes).toEqual({ light: "ink" });
    expect(effect.glsl).toMatch(/c\.dark/);
  });

  it("takes bindings on amplitude and height without changing the program", () => {
    const base = planTree([node()], env).key;
    const bound = planTree([node({ amplitude: { bind: "scroll", to: [0.1, 1] }, height: { bind: "intro", to: [0.1, 0.7] } })], env);
    expect(bound.key).toBe(base);
  });
});
