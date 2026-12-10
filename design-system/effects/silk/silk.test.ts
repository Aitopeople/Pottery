import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { Silk } from "./silk";

const effect = Silk.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "s", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("silk", () => {
  it("compiles with the real standard chunks into one full-resolution T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", cost: 1, animated: true, warnings: [] });
    expect(plan.passes.map((p) => p.scale)).toEqual([1]);
  });

  it("changes detail, colors and speed without recompiling", () => {
    const a = planTree([node()], env).key;
    expect(planTree([node({ detail: 8, speed: 1, scale: 2, colors: ["--color-graphic-3"] })], env).key).toBe(a);
  });

  it("takes bindings on sheen and light without changing the program", () => {
    const a = planTree([node()], env).key;
    const bound = planTree([node({ sheen: { bind: "intro", to: [0, 0.8] }, light: { bind: "pointer", axis: "x", to: [-0.8, 0.8] } })], env);
    expect(bound.key).toBe(a);
  });

  it("draws for both themes from c.dark and leaves the intro reveal to the runtime", () => {
    expect(effect.glsl).toMatch(/c\.dark/);
    expect(effect.themes).toEqual({ light: "own" });
    expect(effect.reveal).toBe("alpha");
    expect(effect.glsl).not.toMatch(/c\.reveal/);
    // T1 now: silk draws in the screen pass, and the compiler's reveal wraps it there.
    expect(planTree([node()], env).passes.at(-1)!.fragment).toMatch(/\* u_reveal/);
  });
});
