import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { SvgMask } from "./svg-mask";

const def = (layer: unknown) => (layer as { effect: EffectDefinition }).effect;
const node = (id: string, layer: unknown, props: Record<string, unknown> = {}, common: Partial<LayerNode["common"]> = {}): LayerNode => ({
  id,
  effect: def(layer),
  props,
  common: { blend: "normal", opacity: 1, visible: true, ...common },
});
const env: CompileEnv = { coarse: false, floatTargets: true };
const screen = (layers: LayerNode[]) => {
  const plan = planTree(layers, env);
  return { plan, fragment: plan.passes[plan.passes.length - 1].fragment };
};

// A generator that reads a shape's distance and edge gradient, as liquid-metal does.
const reader = { effect: { ...def(SvgMask), name: "reader", kind: "generator", preprocess: undefined, extra: {}, props: { shape: { type: "shape" } }, uses: [], glsl: "vec4 effect(Ctx c) { return vec4(p_shape_edge(c)) * step(p_shape(c), 0.0); }" } };

describe("svg-mask", () => {
  it("compiles with the real standard chunks into one static T1 pass that samples its field texture", () => {
    const { plan, fragment } = screen([node("logo", SvgMask)]);
    expect(plan).toMatchObject({ tier: "T1", animated: false, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].inputs).toEqual([{ sampler: "l0_t_field", from: "pre:logo:field" }]);
    expect(fragment).toContain("float l0_edge(Ctx c)");
  });

  it("hands its edge gradient to a layer that reads it through a shape prop", () => {
    const { fragment } = screen([node("logo", SvgMask, {}, { visible: false }), node("m", reader, { shape: "logo" })]);
    expect(fragment).toContain("float l1_p_shape_edge(Ctx c) { return l0_edge(c); }");
  });

  it("refuses an image from another origin, and measures nothing without its anchor", () => {
    const container = document.createElement("div");
    document.body.append(container);
    const pre = def(SvgMask).preprocess!;
    expect(pre.measure({ layer: "logo", props: { pad: 32 }, container })).toEqual({ extra: { frame: [0, 0, 0, 0], range: 1 } });
    container.innerHTML = `<img data-effect-anchor="logo" src="https://cdn.example/logo.svg" alt="">`;
    expect(() => pre.measure({ layer: "logo", props: { pad: 32 }, container })).toThrow("only same-origin images are read");
    container.remove();
  });

  it("keys the field by the markup, so a changed logo is made again", () => {
    const container = document.createElement("div");
    container.innerHTML = `<svg data-effect-anchor="logo" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>`;
    document.body.append(container);
    const pre = def(SvgMask).preprocess!;
    const a = pre.measure({ layer: "logo", props: { pad: 32 }, container })!.key;
    container.querySelector("circle")!.setAttribute("r", "3");
    expect(pre.measure({ layer: "logo", props: { pad: 32 }, container })!.key).not.toBe(a);
    container.remove();
  });
});
