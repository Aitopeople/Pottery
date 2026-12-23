import { describe, expect, it } from "vitest";
import { defineEffect, planTree, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { FlowField } from "./flow-field";

const effect = FlowField.effect as unknown as EffectDefinition;
const node = (props: Record<string, unknown> = {}, e: EffectDefinition = effect): LayerNode => ({ id: "f", effect: e, props, common: { blend: "normal", opacity: 1, visible: true } });
const env = { coarse: false, floatTargets: true };

describe("flow-field", () => {
  it.each([1, 2])("compiles %i warp level(s) with the real standard chunks as a half-resolution T2 field", (levels) => {
    const plan = planTree([node({ levels })], env);
    expect(plan).toMatchObject({ tier: "T2", warnings: [] });
    expect(plan.passes.map((p) => p.scale)).toEqual([0.5, 1]);
    expect(plan.passes[0].fragment).toMatch(new RegExp(`const int l0_p_levels = ${levels};`));
  });

  it("recompiles when the level count changes", () => {
    expect(planTree([node({ levels: 1 })], env).key).not.toBe(planTree([node({ levels: 2 })], env).key);
  });

  it("belongs in T2: the compiler warns about domain warping at full resolution", () => {
    const asT1 = defineEffect({ ...effect, name: "flow-field-t1", tier: "T1", budgetWhen: undefined } as Parameters<typeof defineEffect>[0]) as unknown as EffectDefinition;
    const costly = (e?: EffectDefinition) => planTree([node({}, e)], env).warnings.filter((w) => w.cost).map((w) => w.message);
    expect(costly()).toEqual([]);
    expect(costly(asT1)).toEqual([expect.stringContaining("noise.warp1"), expect.stringContaining("noise.warp2")]);
  });

  it("counts one level as T1 in the page budget, while it still renders as a T2 field", () => {
    expect(planTree([node({ levels: 2 })], env)).toMatchObject({ tier: "T2", cost: 3 });
    expect(planTree([node({ levels: 1 })], env)).toMatchObject({ tier: "T2", cost: 1 });
    expect(planTree([node({})], env).cost).toBe(3);
  });
});
