import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { MeshGradient, meshAnchors } from "./mesh-gradient";

const effect = MeshGradient.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "m", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("mesh-gradient", () => {
  it("compiles with the real standard chunks into one full-resolution T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].scale).toBe(1);
    // The anchors arrive as an 8-slot vec2 array filled by the cpu step.
    expect(plan.passes[0].block.fields).toContainEqual(expect.objectContaining({ name: "l0_x_anchors", type: "vec2", count: 8 }));
  });

  it("changes count, colors and speed without recompiling", () => {
    const a = planTree([node()], env).key;
    expect(planTree([node({ count: 3, speed: 1.5, colors: ["--color-primary", "--color-info"] })], env).key).toBe(a);
  });

  it("places the same anchors for the same seed and time, and spreads them over the canvas", () => {
    expect(meshAnchors(3, 1.2, 16 / 9)).toEqual(meshAnchors(3, 1.2, 16 / 9));
    expect(meshAnchors(4, 1.2, 16 / 9)).not.toEqual(meshAnchors(3, 1.2, 16 / 9));
    const pts = meshAnchors(0, 0, 2);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    // Within reach of the canvas (short side −0.5…0.5, long side ±aspect/2; a point may drift a little past an
    // edge, which keeps the edges colored) and not bunched in one corner.
    for (const [x, y] of pts) {
      expect(Math.abs(x)).toBeLessThan(2 * 0.65);
      expect(Math.abs(y)).toBeLessThan(0.65);
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.5);
  });
});
