import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { ProgressiveBlur } from "./progressive-blur";

const effect = ProgressiveBlur.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({
  id: "a", effect, props, common: { blend: "normal", opacity: 1, visible: true },
});
const env = { coarse: false, floatTargets: true };
const plan = (props = {}) => planTree([node(props)], env);

describe("progressive-blur", () => {
  it("keeps the source at full resolution and builds its pyramid only once", () => {
    const base = plan();
    expect(base).toMatchObject({ tier: "T2", animated: false, warnings: [] });
    expect(base.passes).toHaveLength(2);
    expect(base.passes[0]).toMatchObject({ scale: 1, target: { mipmaps: "linear" } });
    const eightBit = planTree([node()], { coarse: true, floatTargets: false });
    expect(eightBit.passes[0].target).toMatchObject({ format: "rgba8", mipmaps: "linear" });
    expect(eightBit.warnings).toEqual([]);
  });

  it("selects the side at runtime and allows the radius to follow a binding", () => {
    for (const edge of ["left", "right", "top", "bottom"]) {
      expect(plan({ edge, radius: 0 }).key).toBe(plan().key);
    }
    const bound = plan({ radius: { bind: "scroll", to: [0, 28] } });
    expect(bound.animated).toBe(true);
    expect(bound.key).toBe(plan().key);
    expect(bound.activity?.time).toBe(false);
  });
});
