import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { Metaballs, metaballPaths } from "./metaballs";

const effect = Metaballs.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "m", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("metaballs", () => {
  it("compiles with the real standard chunks into one full-resolution T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].scale).toBe(1);
    // The balls arrive as an 8-slot vec3 array filled by the cpu step.
    expect(plan.passes[0].block.fields).toContainEqual(expect.objectContaining({ name: "l0_x_balls", type: "vec3", count: 8 }));
  });

  it("changes count, size, gooeyness and colors without recompiling", () => {
    const a = planTree([node()], env).key;
    expect(planTree([node({ count: 2, size: 0.3, gooeyness: 1, reach: 0, colors: ["--color-primary"] })], env).key).toBe(a);
  });

  it("thresholds the field with fwidth and adds the pointer as one more ball", () => {
    expect(effect.glsl).toMatch(/sdf_aastep\(T, field\)/);
    expect(effect.glsl).toMatch(/c\.pointer/);
  });

  it("moves the same balls for the same seed and time, within reach of the canvas", () => {
    expect(metaballPaths(2, 3.5, 16 / 9)).toEqual(metaballPaths(2, 3.5, 16 / 9));
    expect(metaballPaths(3, 3.5, 16 / 9)).not.toEqual(metaballPaths(2, 3.5, 16 / 9));
    for (const t of [0, 1.7, 40]) {
      for (const [x, y, z] of metaballPaths(0, t, 2)) {
        // The short side spans −0.5…0.5 and the long one ±aspect/2: the centers stay inside.
        expect(Math.abs(x)).toBeLessThan(1);
        expect(Math.abs(y)).toBeLessThan(0.5);
        expect(z).toBeGreaterThanOrEqual(0.75);
        expect(z).toBeLessThanOrEqual(1.25);
      }
    }
  });
});
