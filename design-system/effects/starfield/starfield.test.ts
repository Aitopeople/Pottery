import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { Starfield } from "./starfield";

const effect = Starfield.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "s", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("starfield", () => {
  it("compiles with the real standard chunks into one full-resolution T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].scale).toBe(1);
  });

  it("changes depth, density, size and colors without recompiling", () => {
    const a = planTree([node()], env).key;
    expect(planTree([node({ depth: 1, density: 1, size: 3, twinkle: 0, colors: ["--color-fg"] })], env).key).toBe(a);
  });

  it("takes warp from scroll velocity, and density from scroll or intro, without changing the program", () => {
    const a = planTree([node()], env).key;
    const bound = planTree([node({ warp: { bind: "scroll-velocity", to: [0, 1] }, density: { bind: "intro", to: [0.05, 0.45] } })], env);
    expect(bound.key).toBe(a);
  });

  it("looks at four cells a layer without a loop, one hash each", () => {
    // A loop costs the CPU renderer more than the cells it visits, and 3x3 cells on three layers do not fit T1.
    expect(effect.glsl).not.toMatch(/\bfor\s*\(/);
    expect(effect.glsl.match(/best = pick\(/g)).toHaveLength(4);
    expect(effect.glsl.match(/noise_hash\d\d\(/g)).toHaveLength(1);
  });

  it("reads the scroll progress for parallax and declares the ink theme", () => {
    expect(effect.glsl).toMatch(/c\.progress/);
    expect(effect.themes).toEqual({ light: "ink" });
  });
});
