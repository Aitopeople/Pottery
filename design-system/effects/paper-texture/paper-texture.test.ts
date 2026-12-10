import { describe, expect, it } from "vitest";
import { planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { PaperTexture } from "./paper-texture";

const effect = PaperTexture.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}): LayerNode => ({ id: "p", effect, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("paper-texture", () => {
  it("compiles with the real standard chunks into one T0 pass that does not animate", () => {
    const plan = planTree([node()], env);
    expect(plan).toMatchObject({ tier: "T0", animated: false, warnings: [] });
    expect(plan.passes).toHaveLength(1);
  });

  it("reads nothing that changes, so the canvas renders it once", () => {
    expect(effect.glsl).not.toMatch(/c\.(time|pointer|progress|reveal)\b/);
    expect(effect.cpu).toBeUndefined();
    expect(effect.reveal).toBe("none");
  });

  it("changes its color, folds and texture amounts without recompiling", () => {
    const a = planTree([node()], env).key;
    expect(planTree([node({ color: "--color-warning-subtle", folds: 4, crease: 1, grain: 0, fibers: 1, scale: 2 })], env).key).toBe(a);
  });

  it("stays still over another layer with a multiply blend", () => {
    const plan = planTree([node(), { ...node({ folds: 0 }), id: "q", common: { blend: "multiply", opacity: 0.6, visible: true } }], env);
    expect(plan).toMatchObject({ tier: "T0", animated: false });
  });
});
