import { describe, expect, it } from "vitest";
import { planTree, type CompileEnv, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { TextMask } from "./text-mask";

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
const reader = { effect: { ...def(TextMask), name: "reader", kind: "generator", preprocess: undefined, extra: {}, props: { shape: { type: "shape" } }, uses: [], glsl: "vec4 effect(Ctx c) { return vec4(p_shape_edge(c)) * step(p_shape(c), 0.0); }" } };

describe("text-mask", () => {
  it("compiles with the real standard chunks into one static T1 pass that samples its field texture", () => {
    const { plan, fragment } = screen([node("title", TextMask)]);
    expect(plan).toMatchObject({ tier: "T1", animated: false, warnings: [] });
    expect(plan.passes).toHaveLength(1);
    expect(plan.passes[0].inputs).toEqual([{ sampler: "l0_t_field", from: "pre:title:field" }]);
    expect(fragment).toContain("float l0_edge(Ctx c)");
  });

  it("hands its edge gradient to a layer that reads it through a shape prop", () => {
    const { fragment } = screen([node("title", TextMask, {}, { visible: false }), node("m", reader, { shape: "title" })]);
    expect(fragment).toContain("float l1_p_shape_edge(Ctx c) { return l0_edge(c); }");
  });

  it("measures nothing and draws nothing without its anchor", () => {
    const container = document.createElement("div");
    document.body.append(container);
    expect(def(TextMask).preprocess!.measure({ layer: "title", props: { pad: 48 }, container })).toEqual({ extra: { frame: [0, 0, 0, 0], range: 1 } });
    container.remove();
  });

  it("keys the field by the text, so the same heading is made once and a new text is made again", () => {
    const container = document.createElement("div");
    container.innerHTML = `<h1 data-effect-anchor="title">Made to be read</h1>`;
    document.body.append(container);
    const pre = def(TextMask).preprocess!;
    const a = pre.measure({ layer: "title", props: { pad: 48 }, container })!;
    expect(a.element).toBe(container.querySelector("h1"));
    expect(pre.measure({ layer: "title", props: { pad: 48 }, container })!.key).toBe(a.key);
    container.querySelector("h1")!.textContent = "Made to be heard";
    expect(pre.measure({ layer: "title", props: { pad: 48 }, container })!.key).not.toBe(a.key);
    container.remove();
  });
});
