import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { DotField } from "./dot-field";

const effect = DotField.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "d", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("dot-field", () => {
  it("compiles with the real standard chunks into one full-resolution T1 pass", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T1", animated: true, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].scale).toBe(1);
  });

  it("changes spacing, size, push and colors without recompiling", () => {
    const a = planTree([node()], env).key;
    expect(planTree([node({ spacing: 12, size: 0.3, push: 1, falloff: 0.8, colors: ["--color-primary"] })], env).key).toBe(a);
  });

  it("takes scroll and intro bindings on size, push and wave without changing the program", () => {
    const a = planTree([node()], env).key;
    const bound = planTree([node({ size: { bind: "intro", to: [0.04, 0.12] }, push: { bind: "scroll", to: [0, 1] }, wave: { bind: "scroll", to: [0, 1] } })], env);
    expect(bound.key).toBe(a);
  });

  it("reads the pointer from Ctx and looks at the 2×2 cells around each pixel, written out", () => {
    expect(effect.glsl).toMatch(/c\.pointer/);
    expect(effect.glsl.match(/dotAt\(h/g)).toHaveLength(4);
    expect(effect.glsl).not.toMatch(/\bfor\s*\(/);
  });
});
