import { describe, expect, it } from "vitest";
import { defineEffect } from "../define";
import { EffectCompileError, type CompileEnv, type EffectDefinition, type LayerNode, type Plan } from "../types";
import { DITHER_LINE, layerSources, locateGlslErrors, planTree, pointerApplies } from "./compile";
import { STD } from "../std/index";
import { anchors, bloom, blur, circle, domainWarp, fakeStd, gradient, grain, L, mesh, ripple, rays, stepped, swirl, trail, vignette } from "./compile.fixtures";

const env: CompileEnv = { coarse: false, floatTargets: true };
const plan = (layers: LayerNode[], e: CompileEnv = env) => planTree(layers, e, fakeStd);
const screen = (p: Plan) => p.passes[p.passes.length - 1];

describe("clock inputs", () => {
  const gated = defineEffect({
    name: "drift", tier: "T1", kind: "generator", description: { en: "Drift", ko: "흐름" },
    props: {
      speed: { type: "number", range: [0, 1], default: 1 },
      twinkle: { type: "number", range: [0, 1], default: 0, bindable: ["scroll"] },
    },
    timeInputs: ["speed", "twinkle"],
    glsl: "vec4 effect(Ctx c) { return vec4(sin(c.time * (p_speed + p_twinkle))); }",
  });
  it("changes scheduling without changing the shader, preserving independent clocks and bindings", () => {
    const stopped = plan([L(gated, { speed: 0 })]);
    expect(stopped.activity?.time).toBe(false);
    expect(stopped.key).toBe(plan([L(gated)]).key);
    expect(plan([L(gated)]).activity?.time).toBe(true);
    expect(plan([L(gated, { speed: 0, twinkle: 0.2 })]).activity?.time).toBe(true);
    expect(plan([L(gated, { speed: 0, twinkle: { bind: "scroll", to: [0, 1] } })]).activity?.time).toBe(true);
    expect(plan([L(gated, { speed: 0 }, { id: "base" }), L(gated, {}, { id: "other" })]).activity?.time).toBe(true);
  });
  it("rejects empty or misspelled time dependencies", () => {
    expect(() => defineEffect({ ...gated, timeInputs: [] })).toThrow(/timeInputs/);
    expect(() => defineEffect({ ...gated, timeInputs: ["sped"] })).toThrow(/timeInputs/);
  });
});
/** main()'s statements, without the compiler's prologue and output lines. */
const body = (fragment: string) => fragment.slice(fragment.indexOf("void main()"));

/** README rule 4: passes = gathers + histories + low-resolution fields + transforms + 1. */
function formula(layers: LayerNode[]): number {
  let n = 0;
  const walk = (list: LayerNode[]) =>
    list.forEach((l) => {
      if (l.common.visible !== false) {
        const { kind, tier } = l.effect;
        if (kind === "gather" || kind === "history") n++;
        if (tier === "T2" && kind === "generator") n++;
        const t = l.common.transform;
        if (t && ((t.rotate ?? 0) !== 0 || (t.scale ?? 1) !== 1)) n++;
      }
      if (l.children) walk(l.children);
    });
  walk(layers);
  return n + 1;
}

function effectWith(glsl: string, more: Partial<Parameters<typeof defineEffect>[0]> = {}): EffectDefinition {
  return defineEffect({ name: "custom", kind: "generator", tier: "T1", description: { en: "x", ko: "x" }, glsl, ...more } as Parameters<typeof defineEffect>[0]);
}

function compileError(fn: () => unknown): EffectCompileError {
  try {
    fn();
  } catch (e) {
    if (e instanceof EffectCompileError) return e;
    throw e;
  }
  throw new Error("expected an EffectCompileError");
}

describe("how a tree becomes passes", () => {
  it("folds a flat stack of generators and pointwise layers into the screen pass", () => {
    const layers = [L(mesh), L(rays, {}, { blend: "screen", opacity: 0.4 }), L(grain), L(vignette)];
    const p = plan(layers);
    expect(p.passes).toHaveLength(1);
    expect(p.passes).toHaveLength(formula(layers));
    expect(screen(p)).toMatchObject({ id: "screen", target: "screen", scale: 1, inputs: [] });
    const main = body(screen(p).fragment);
    expect(main).toContain("l0_effect(pottery_ctx(pottery_uv))");
    expect(main).toContain("pottery_blend_screen(");
    expect(main).toContain("l2_effect(pottery_ctx(pottery_uv), ");
    expect(main).toContain("l3_effect(pottery_ctx(pottery_uv), ");
  });

  it("folds a run of warps into one coordinate function and draws the layers below at its result", () => {
    const layers = [L(mesh), L(grain), L(swirl), L(ripple)];
    const p = plan(layers);
    expect(p.passes).toHaveLength(1);
    expect(p.passes).toHaveLength(formula(layers));
    const main = body(screen(p).fragment);
    // ripple (top) first, then swirl at ripple's result, then everything below at swirl's result.
    const top = /vec2 (v\d+) = l3_effect\(pottery_ctx\(pottery_uv\), pottery_uv\);/.exec(main)!;
    const next = new RegExp(`vec2 (v\\d+) = l2_effect\\(pottery_ctx\\(${top[1]}\\), ${top[1]}\\);`).exec(main)!;
    expect(next).not.toBeNull();
    expect(main).toContain(`l0_effect(pottery_ctx(${next[1]}))`);
    expect(main).toContain(`l1_effect(pottery_ctx(${next[1]}), `);
  });

  it("cuts a pass below a gather: what is below renders to a texture first", () => {
    const layers = [L(mesh), L(blur), L(grain)];
    const p = plan(layers);
    expect(p.passes).toHaveLength(2);
    expect(p.passes).toHaveLength(formula(layers));
    const [below, top] = p.passes;
    expect(below).toMatchObject({ id: "p0", scale: 1, target: { format: "rgba16f", mipmaps: false } });
    expect(body(below.fragment)).toContain("l0_effect(");
    expect(body(below.fragment)).not.toContain("l1_effect(");
    expect(top.inputs).toEqual([{ sampler: "s0", from: "p0" }]);
    expect(body(top.fragment)).toContain("l1_effect(pottery_ctx(pottery_uv), s0)");
    expect(body(top.fragment)).toContain("l2_effect(");
  });

  it("renders a T2 field at half resolution and puts grain and dither on top at full resolution", () => {
    const layers = [L(domainWarp), L(grain)];
    const p = plan(layers);
    expect(p.passes).toHaveLength(2);
    expect(p.passes).toHaveLength(formula(layers));
    expect(p.passes[0]).toMatchObject({ scale: 0.5, target: { format: "rgba16f", mipmaps: false } });
    expect(p.passes[0].fragment).toContain("#define POTTERY_PASS_SCALE 0.5");
    const top = screen(p);
    expect(top.scale).toBe(1);
    expect(body(top.fragment)).toContain("pottery_texture(s0, pottery_uv)");
    expect(body(top.fragment)).toContain("l1_effect(");
    expect(p.tier).toBe("T2");
    expect(p.cost).toBe(4);
  });

  it("gives a history layer the stack below as a texture and its own previous frame", () => {
    const layers = [L(mesh), L(trail)];
    const p = plan(layers);
    // The history layer renders into its own ping-pong target: one pass more than the README's formula.
    expect(p.passes).toHaveLength(3);
    expect(p.passes).toHaveLength(formula(layers) + 1);
    const [below, history, top] = p.passes;
    expect(body(below.fragment)).toContain("l0_effect(");
    expect(history.inputs).toEqual([
      { sampler: "s0", from: "p0" },
      { sampler: "s1", from: "prev:p1" },
    ]);
    expect(body(history.fragment)).toContain("l1_effect(pottery_ctx(pottery_uv), s0, s1)");
    expect(history.cacheable).toBe(false);
    expect(top.inputs).toEqual([{ sampler: "s0", from: "p1" }]);
    expect(p.tier).toBe("T3");
  });

  it("renders a transformed layer to a texture and resamples it; an identity transform makes nothing", () => {
    const turned = [L(mesh), L(rays, {}, { transform: { rotate: 15 } })];
    const p = plan(turned);
    expect(p.passes).toHaveLength(2);
    expect(p.passes).toHaveLength(formula(turned));
    expect(body(screen(p).fragment)).toContain("pottery_transformed(s0, pottery_uv, l1_c_rotate, l1_c_scale)");
    const fields = screen(p).block.fields.filter((f) => f.source.kind === "common");
    expect(fields.map((f) => f.source)).toEqual([
      { kind: "common", layer: turned[1].id, field: "rotate" },
      { kind: "common", layer: turned[1].id, field: "scale" },
    ]);
    const identity = [L(mesh), L(rays, {}, { transform: { rotate: 0, scale: 1 } })];
    expect(plan(identity).passes).toHaveLength(1);
    expect(plan(identity).passes).toHaveLength(formula(identity));
  });

  it("evaluates a mask in the same shader, and renders it to a texture when it is read through warped coordinates", () => {
    const inline = [L(circle, {}, { id: "dot", visible: false }), L(mesh, {}, { mask: "dot" })];
    const p1 = plan(inline);
    expect(p1.passes).toHaveLength(1);
    expect(body(screen(p1).fragment)).toContain("vec4(pottery_coverage(l0_effect(pottery_ctx(pottery_uv))))");
    // The hidden mask source still costs what it draws.
    expect(p1.cost).toBe(2);

    const warped = [L(circle, {}, { id: "dot", visible: false }), L(mesh, {}, { mask: "dot" }), L(swirl)];
    const p2 = plan(warped);
    expect(p2.passes).toHaveLength(2);
    expect(p2.passes).toHaveLength(formula(warped) + 1);
    expect(body(p2.passes[0].fragment)).toContain("pottery_coverage(l0_effect(pottery_ctx(pottery_uv)))");
    const main = body(screen(p2).fragment);
    expect(main).toMatch(/pottery_texture\(s0, v\d+\)/);
    expect(main).not.toContain("l0_effect(");
  });

  it("scopes an effect to its children: inline for pointwise and warp, a texture for a gather", () => {
    const pointwise = [L(mesh), L(vignette, {}, {}, [L(rays), L(grain)])];
    expect(plan(pointwise).passes).toHaveLength(1);
    expect(plan(pointwise).passes).toHaveLength(formula(pointwise));
    const main = body(screen(plan(pointwise)).fragment);
    // The vignette reads only its children; the result goes over the mesh.
    expect(main).toMatch(/l1_effect\(pottery_ctx\(pottery_uv\), v\d+\)/);
    expect(main).toContain("pottery_over(");

    const warp = [L(mesh), L(swirl, {}, {}, [L(rays)])];
    expect(plan(warp).passes).toHaveLength(1);
    expect(body(screen(plan(warp)).fragment)).toMatch(/l2_effect\(pottery_ctx\(v\d+\)\)/);

    const gather = [L(mesh), L(blur, {}, {}, [L(rays), L(grain)])];
    const p = plan(gather);
    expect(p.passes).toHaveLength(2);
    expect(p.passes).toHaveLength(formula(gather));
    expect(body(p.passes[0].fragment)).not.toContain("l0_effect(");
    expect(body(screen(p).fragment)).toContain("l0_effect(");
  });

  it("never puts a gather and a warp in one pass", () => {
    const layers = [L(mesh), L(blur), L(swirl)];
    const p = plan(layers);
    expect(p.passes).toHaveLength(3);
    const main = body(screen(p).fragment);
    expect(main).toContain("l2_effect(");
    expect(main).not.toContain("l1_effect(");
    expect(body(p.passes[1].fragment)).toContain("l1_effect(");
  });

  it("skips hidden layers and draws an empty tree as one transparent pass", () => {
    const p = plan([L(mesh, {}, { visible: false }), L(blur, {}, { visible: false })]);
    expect(p.passes).toHaveLength(1);
    expect(p).toMatchObject({ tier: "T0", cost: 0, animated: false });
    expect(plan([]).passes).toHaveLength(1);
  });

  it("asks for mipmaps on a gather's input when the gather reads textureLod", () => {
    const p = plan([L(mesh), L(bloom)]);
    expect(p.passes[0].target).toEqual({ format: "rgba16f", mipmaps: "linear" });
    expect(plan([L(mesh), L(blur)]).passes[0].target).toEqual({ format: "rgba16f", mipmaps: false });
  });
});

describe("caching and animation", () => {
  it("marks passes below every animated layer cacheable", () => {
    const p = plan([L(gradient), L(blur), L(grain)]);
    expect(p.passes.map((x) => x.cacheable)).toEqual([true, false]);
    expect(p.animated).toBe(true);
    expect(plan([L(mesh), L(blur)]).passes[0].cacheable).toBe(false);
  });

  it("is not animated when nothing reads time or input", () => {
    expect(plan([L(gradient), L(vignette)]).animated).toBe(false);
    expect(plan([L(gradient), L(swirl, { amount: { bind: "pointer", axis: "x", to: [0, 2] } })]).animated).toBe(true);
    expect(plan([L(anchors)]).animated).toBe(true);
    expect(plan([L(anchors)]).activity?.time).toBe(true);
    expect(plan([L(gradient), L(swirl, { amount: { bind: "pointer", axis: "x", to: [0, 2] } })]).activity?.time).toBe(false);
  });

  it("keeps the key when colors, speeds or ids change and changes it with the structure", () => {
    const base = plan([L(mesh, { speed: 0.4, colors: ["--a", "--b"] }, { id: "x" }), L(grain, {}, { opacity: 0.5 })]);
    const same = plan([L(mesh, { speed: 1.7, colors: ["--c", "--d", "--e"] }, { id: "y" }), L(grain, { amount: 0.3 }, { opacity: 0.8 })]);
    expect(same.key).toBe(base.key);
    expect(same.passes.map((p) => p.fragment)).toEqual(base.passes.map((p) => p.fragment));

    const blended = plan([L(mesh), L(grain, {}, { opacity: 0.5, blend: "multiply" })]);
    expect(blended.key).not.toBe(base.key);
    const opaque = plan([L(mesh), L(grain)]);
    expect(opaque.key).not.toBe(base.key);
    const hidden = plan([L(mesh), L(grain, {}, { opacity: 0.5, visible: false })]);
    expect(hidden.key).not.toBe(base.key);
    expect(plan([L(mesh), L(grain, {}, { opacity: 0.5 })], { coarse: true, floatTargets: true }).key).not.toBe(base.key);
  });

  it("puts compile-time values in the key, and recompile props only when they cross", () => {
    const k = (props: Record<string, unknown>) => plan([L(stepped, props)]).key;
    expect(k({ bands: 4 })).not.toBe(k({ bands: 5 }));
    expect(k({ style: "soft" })).not.toBe(k({ style: "hard" }));
    expect(k({ invert: true })).toBe(k({ invert: false }));
    expect(k({ distortion: 0.2 })).toBe(k({ distortion: 0.9 }));
    expect(k({ distortion: 0 })).not.toBe(k({ distortion: 0.2 }));
    const frag = screen(plan([L(stepped, { bands: 6, style: "hard", distortion: 0.5 })])).fragment;
    expect(frag).toContain("const int l0_p_bands = 6;");
    expect(frag).toContain("const int l0_p_style = 1;");
    expect(frag).toContain("const bool l0_p_distortion_on = true;");
    expect(frag).toContain("#define l0_p_invert (l0_pb_invert != 0)");
  });
});

describe("names", () => {
  it("prefixes every author identifier with the layer's position, so two layers of one effect never clash", () => {
    const a = L(mesh, {}, { id: "back" });
    const b = L(mesh, {}, { id: "front", blend: "screen" });
    const frag = screen(plan([a, b])).fragment;
    for (const i of [0, 1]) {
      expect(frag).toContain(`float l${i}_wave(vec2 p) {`);
      expect(frag).toContain(`vec4 l${i}_effect(Ctx c) {`);
      expect(frag).toContain(`fbm(p * 2.0 + l${i}_p_swirl)`);
      expect(frag).toContain(`l${i}_wave(p + float(i))`);
    }
    expect(frag).not.toMatch(/vec4 effect\(/);
    // Ctx members and std functions are not renamed.
    expect(frag).toContain("c.time * l0_p_speed");
    expect(frag.match(/^float fbm\(vec2 p\) \{$/gm)).toHaveLength(1);
    const fields = screen(plan([a, b])).block.fields.filter((f) => f.source.kind === "prop");
    expect(fields.map((f) => [f.name, f.source])).toEqual([
      ["l0_p_colors", { kind: "prop", layer: "back", prop: "colors" }],
      ["l0_p_colors_count", { kind: "prop", layer: "back", prop: "colors" }],
      ["l0_p_speed", { kind: "prop", layer: "back", prop: "speed" }],
      ["l0_p_swirl", { kind: "prop", layer: "back", prop: "swirl" }],
      ["l1_p_colors", { kind: "prop", layer: "front", prop: "colors" }],
      ["l1_p_colors_count", { kind: "prop", layer: "front", prop: "colors" }],
      ["l1_p_speed", { kind: "prop", layer: "front", prop: "speed" }],
      ["l1_p_swirl", { kind: "prop", layer: "front", prop: "swirl" }],
    ]);
  });

  it("numbers the layers for #line so a GL error points at the author's line", () => {
    const layers = [L(mesh, {}, { id: "m" }), L(grain, {}, { id: "g" })];
    const frag = screen(plan(layers)).fragment;
    expect(frag).toContain("#line 1 1\n");
    expect(frag).toContain("#line 1 2\n");
    expect(layerSources(layers)).toEqual([
      { layer: "m", effect: "mesh" },
      { layer: "g", effect: "grain" },
    ]);
    const [e] = locateGlslErrors("ERROR: 2:4: 'n' : undeclared identifier\n", layers);
    expect(e).toMatchObject({ layer: "g", effect: "grain", line: 4, message: "'n' : undeclared identifier" });
  });

  it("resets #line after each layer to the fragment's own numbering", () => {
    const frag = screen(plan([L(mesh), L(grain)])).fragment;
    const lines = frag.split("\n");
    lines.forEach((line, i) => {
      const m = /^#line (\d+) 0$/.exec(line);
      if (m) expect(Number(m[1])).toBe(i + 2);
    });
  });
});

describe("standard chunks", () => {
  it("includes the chunks from uses and their deps once, deps first", () => {
    const frag = screen(plan([L(mesh), L(grain), L(stepped)])).fragment;
    const order = [...frag.matchAll(/^\/\/ std: (\S+)$/gm)].map((m) => m[1]);
    expect(order).toEqual(["noise.hash", "noise.value2", "noise.fbm", "color.oklab", "color.ramp"]);
  });

  it("includes nothing a pass does not use", () => {
    const p = plan([L(mesh), L(blur), L(vignette)]);
    expect(p.passes[0].fragment).toContain("// std: noise.fbm");
    expect(screen(p).fragment).not.toContain("// std:");
  });

  it("puts POTTERY_COARSE in every pass", () => {
    expect(screen(plan([L(mesh)], { coarse: true, floatTargets: true })).fragment).toContain("#define POTTERY_COARSE 1");
    expect(screen(plan([L(mesh)])).fragment).toContain("#define POTTERY_COARSE 0");
  });
});

describe("pointerApplies", () => {
  const props = { follow: { type: "boolean", default: false }, strength: { type: "number", default: 0.5, range: [0, 1] } } as const;
  const gated = { props, pointerWhen: [{ props: { follow: true } }] } as unknown as EffectDefinition;
  const always = { props } as unknown as EffectDefinition;

  it("is true without pointerWhen, and in a configuration it names", () => {
    expect(pointerApplies(always, {})).toBe(true);
    expect(pointerApplies(gated, { follow: true })).toBe(true);
  });

  it("is false for the default or another value, and true while the gating prop is bound", () => {
    expect(pointerApplies(gated, {})).toBe(false);
    expect(pointerApplies(gated, { follow: false, strength: 1 })).toBe(false);
    expect(pointerApplies(gated, { follow: { bind: "scroll", to: [0, 1] } })).toBe(true);
  });
});

describe("what the compiler rejects", () => {
  const at = (e: EffectCompileError) => [e.line, e.column];

  it("an include outside uses", () => {
    const fx = effectWith(`\n#include "noise.hash"\n#include "noise.fbm"\nvec4 effect(Ctx c) { return vec4(fbm(c.uv)); }\n`, { uses: ["noise.hash"] });
    const e = compileError(() => plan([L(fx, {}, { id: "bad" })]));
    expect(e).toMatchObject({ layer: "bad", effect: "custom" });
    expect(e.message).toContain('"noise.fbm" is not in uses');
    expect(at(e)).toEqual([3, 1]);
  });

  it("a call to a standard function its uses do not list", () => {
    const fx = effectWith(`vec4 effect(Ctx c) {\n  return vec4(hash21(c.px));\n}`);
    const e = compileError(() => plan([L(fx)]));
    expect(e.message).toContain('hash21 is in noise.hash; add "noise.hash" to uses');
    expect(at(e)).toEqual([2, 15]);
  });

  it("an include from uses is fine and leaves no #include in the shader", () => {
    const fx = effectWith(`#include "noise.hash"\nvec4 effect(Ctx c) { return vec4(hash21(c.px)); }`, { uses: ["noise.hash"] });
    const frag = screen(plan([L(fx)])).fragment;
    expect(frag).not.toContain("#include");
  });

  it("a loop without a constant bound", () => {
    const fx = effectWith(`vec4 effect(Ctx c) {\n  float s = 0.0;\n  for (int i = 0; i < p_count; i++) s += 1.0;\n  return vec4(s);\n}`, {
      props: { count: { type: "int", default: 4, range: [1, 8] } },
    });
    const e = compileError(() => plan([L(fx)]));
    expect(e.message).toContain("not a constant");
    expect(at(e)).toEqual([3, 3]);
    const w = compileError(() => plan([L(effectWith(`vec4 effect(Ctx c) {\n  int i = 0;\n  while (i < 4) i++;\n  return vec4(0.0);\n}`))]));
    expect(at(w)).toEqual([3, 3]);
  });

  it("a loop no effect may run", () => {
    const e = compileError(() => plan([L(effectWith(`vec4 effect(Ctx c) {\n  float s = 0.0;\n  for (int i = 0; i < 257; i++) s += 1.0;\n  return vec4(s);\n}`, { tier: "T3" }))]));
    expect(e.message).toContain("257 steps; no effect may run more than 256");
    expect(at(e)).toEqual([3, 3]);
  });

  it("not loops above the tier's bound, nested loops multiplied: those are a cost warning", () => {
    const glsl = `const int N = 6;\nvec4 effect(Ctx c) {\n  float s = 0.0;\n  for (int i = 0; i < 5; i++) {\n    for (int j = 0; j < N; j++) s += 1.0;\n  }\n  return vec4(s);\n}`;
    const [w, ...rest] = plan([L(effectWith(glsl))]).warnings;
    expect(rest).toEqual([]);
    expect(w).toMatchObject({ line: 5, column: 5, cost: true, message: expect.stringContaining("30 steps (5 × 6); a T1 effect is meant to stay within 24") });
    expect(plan([L(effectWith(glsl, { tier: "T2" }))]).warnings).toEqual([]);
  });

  it("not a domain warp chunk in a full-resolution layer: that is a cost warning", () => {
    const fx = (tier: "T1" | "T2") => effectWith(`vec4 effect(Ctx c) { return vec4(0.0); }`, { uses: ["noise.warp1"], tier });
    expect(planTree([L(fx("T1"))], env, STD).warnings).toEqual([expect.objectContaining({ cost: true, message: expect.stringContaining('declare tier "T2"') })]);
    expect(planTree([L(fx("T2"))], env, STD).warnings).toEqual([]);
  });

  it("allows a loop over a compile-time prop, and counts it with the layer's value", () => {
    expect(() => plan([L(stepped, { bands: 8 })])).not.toThrow();
  });

  it("a fract(sin(…)) hash", () => {
    const fx = effectWith(`vec4 effect(Ctx c) {\n  float h = fract(sin(dot(c.uv, vec2(12.9898, 78.233))) * 43758.5453);\n  return vec4(h);\n}`);
    const e = compileError(() => plan([L(fx)]));
    expect(e.message).toContain("fract(sin");
    expect(at(e)).toEqual([2, 13]);
  });

  it("texture() outside a gather or history, or on anything but its inputs", () => {
    const gen = compileError(() => plan([L(effectWith(`vec4 effect(Ctx c) {\n  return texture(s0, c.uv);\n}`))]));
    expect(gen.message).toContain("reads no texture");
    expect(at(gen)).toEqual([2, 10]);
    const g = defineEffect({ name: "peek", kind: "gather", tier: "T1", description: { en: "x", ko: "x" }, glsl: `vec4 effect(Ctx c, sampler2D below) {\n  return texture(s0, c.uv);\n}` });
    const e = compileError(() => plan([L(mesh), L(g)]));
    expect(e.message).toContain("reads only the kind's inputs");
    expect(at(e)).toEqual([2, 18]);
  });

  it("more than 16 KB of uniforms in one pass", () => {
    const big = defineEffect({
      name: "big",
      kind: "generator",
      tier: "T1",
      description: { en: "x", ko: "x" },
      extra: { data: { type: "vec4[]", size: 200 } },
      cpu: () => ({}),
      glsl: `vec4 effect(Ctx c) { return x_data[0]; }`,
    });
    expect(() => plan(Array.from({ length: 5 }, () => L(big, {}, { blend: "add" })))).not.toThrow();
    const e = compileError(() => plan(Array.from({ length: 6 }, (_, i) => L(big, {}, { id: `big-${i}`, blend: "add" }))));
    expect(e.message).toContain("WebGL2 guarantees 16384");
    expect(e.message).toContain("fewer layers");
    expect(e.layer).toBe("big-5");
  });

  it("a prop or extra the effect does not have, at its line", () => {
    const e = compileError(() => plan([L(effectWith(`vec4 effect(Ctx c) {\n  return vec4(p_missing);\n}`))]));
    expect(e.message).toContain('no prop named "missing"');
    expect(at(e)).toEqual([2, 15]);
  });

  it("an effect function with the wrong signature", () => {
    const e = compileError(() => plan([L(effectWith(`\nvec3 effect(Ctx c) { return vec3(0.0); }`))]));
    expect(e.message).toContain("vec4 effect(Ctx c)");
    expect(at(e)).toEqual([2, 6]);
  });

  it("uniform declarations and compiler directives", () => {
    expect(at(compileError(() => plan([L(effectWith(`uniform float t;\nvec4 effect(Ctx c) { return vec4(t); }`))])))).toEqual([1, 1]);
    expect(at(compileError(() => plan([L(effectWith(`\n#version 300 es\nvec4 effect(Ctx c) { return vec4(0.0); }`))])))).toEqual([2, 1]);
  });

  it("a binding the prop does not list, or one on a compile-time prop", () => {
    expect(compileError(() => plan([L(mesh, { speed: { bind: "pointer", axis: "x", to: [0, 1] } })])).message).toContain('takes no "pointer" binding');
    expect(compileError(() => plan([L(stepped, { bands: { bind: "scroll", to: [1, 8] } })])).message).toContain('takes no "scroll" binding');
    expect(() => plan([L(mesh, { swirl: { bind: "pointer", axis: "x", to: [-1, 1] } })])).not.toThrow();
  });

  it("tree mistakes: duplicate ids, unknown or unfit masks, children on a generator, a transform on a pointwise layer", () => {
    expect(compileError(() => plan([L(mesh, {}, { id: "a" }), L(grain, {}, { id: "a" })])).message).toContain('two layers have the id "a"');
    expect(compileError(() => plan([L(mesh, {}, { mask: "nope" })])).message).toContain('mask "nope" names no layer');
    expect(compileError(() => plan([L(grain, {}, { id: "g" }), L(mesh, {}, { mask: "g" })])).message).toContain("must be a generator or a shape");
    expect(compileError(() => plan([L(mesh, {}, {}, [L(rays)])])).message).toContain("takes no children");
    expect(compileError(() => plan([L(mesh), L(grain, {}, { transform: { rotate: 10 } })])).message).toContain("a transform needs");
    expect(compileError(() => plan([L(mesh), L(swirl, {}, { blend: "multiply" })])).message).toContain("a warp moves what is below it");
  });
});

describe("warnings", () => {
  it("warns on color literals other than black, white and transparent", () => {
    const fx = effectWith(
      `vec4 effect(Ctx c) {\n  vec3 k = vec3(1.0, 0.5, 0.2);\n  float l = dot(k, vec3(0.2126, 0.7152, 0.0722));\n  return vec4(0.0) + vec4(1.0) + vec4(k * l, 1.0);\n}`,
    );
    const p = plan([L(fx, {}, { id: "w" })]);
    expect(p.warnings).toHaveLength(1);
    expect(p.warnings[0]).toMatchObject({ layer: "w", effect: "custom", line: 2, column: 12 });
    expect(p.warnings[0].message).toContain("vec3(1.0, 0.5, 0.2)");
  });

  it("warns on a prop the effect does not have", () => {
    const p = plan([L(mesh, { sped: 1 })]);
    expect(p.warnings.map((w) => w.message)).toEqual(['"sped" is not a prop of mesh; it is ignored']);
  });
});

describe("the uniform block", () => {
  it("lays fields out by std140: ctx first, then each layer's props, extras and common values", () => {
    const p = plan([L(anchors, {}, { id: "a" }), L(stepped, {}, { id: "s", opacity: 0.5 })]);
    const fields = screen(p).block.fields.map((f) => [f.name, f.type, f.count ?? 0, f.offset]);
    expect(fields).toEqual([
      ["u_res", "vec2", 0, 0],
      ["u_aspect", "float", 0, 8],
      ["u_time", "float", 0, 12],
      ["u_seed", "float", 0, 16],
      ["u_reveal", "float", 0, 20],
      ["u_progress", "float", 0, 24],
      ["u_pointer", "vec2", 0, 32],
      ["u_dark", "float", 0, 40],
      ["u_pixelRatio", "float", 0, 44],
      ["u_renderRes", "vec2", 0, 48],
      ["l0_p_count", "int", 0, 56],
      ["l0_x_points", "vec2", 8, 64],
      // stepped: bands and style are compile-time constants; distortion is a uniform with an _on constant.
      ["l1_p_distortion", "float", 0, 192],
      ["l1_pb_invert", "int", 0, 196],
      ["l1_p_stops", "vec4", 8, 208],
      ["l1_p_stops_count", "int", 0, 336],
      ["l1_c_opacity", "float", 0, 340],
    ]);
    expect(screen(p).block).toMatchObject({ name: "U", byteSize: 352 });
    expect(screen(p).block.fields.find((f) => f.name === "l0_x_points")!.source).toEqual({ kind: "extra", layer: "a", name: "points" });
    expect(screen(p).block.fields.find((f) => f.name === "l1_c_opacity")!.source).toEqual({ kind: "common", layer: "s", field: "opacity" });
    expect(screen(p).fragment).toContain("  vec2 l0_x_points[8];\n");
  });
});

describe("output", () => {
  it("ends the screen pass with the dither line", () => {
    for (const p of [plan([L(mesh)]), plan([L(mesh), L(blur)]), plan([])]) {
      const main = screen(p).fragment.trimEnd().split("\n");
      expect(main[main.length - 2].trim()).toBe(DITHER_LINE);
      expect(main[main.length - 1]).toBe("}");
    }
  });

  describe("light in a dark theme", () => {
    const ink = effectWith("vec4 effect(Ctx c) { return vec4(c.dark); }", { themes: { light: "ink" } });
    const tube = effectWith("vec4 effect(Ctx c) { return vec4(1.0); }", { lit: true });
    const paint = effectWith("vec4 effect(Ctx c) { return vec4(1.0); }");
    const own = effectWith("vec4 effect(Ctx c) { return vec4(c.dark); }", { themes: { light: "own" } });
    const main = (layers: LayerNode[]) => screen(plan(layers)).fragment.split("void main() {")[1];

    it("goes to the screen as computed, for an ink effect and one declared lit, faded by its own opacity", () => {
      for (const effect of [ink, tube]) expect(main([L(effect)])).toMatch(/pottery_out = pottery_litScreen\(v\d+\);/);
      expect(main([L(ink, {}, { opacity: 0.5 })])).toMatch(/pottery_out = pottery_litScreen\(v\d+\) \* \(l0_c_opacity\);/);
    });

    it("is converted where it is drawn, before what lies over it", () => {
      expect(main([L(ink), L(paint)])).toMatch(/pottery_lit\(v\d+, 0\.0\);[\s\S]*pottery_out = pottery_encode\(/);
      expect(main([L(paint), L(ink)])).toMatch(/pottery_lit\(v\d+, v\d+\.a\);/);
    });

    it("leaves coverage alone: paint at half opacity, an effect with its own light theme, and grain-like layers", () => {
      for (const layers of [[L(paint, {}, { opacity: 0.5 })], [L(own)], [L(mesh), L(vignette)]]) expect(screen(plan(layers)).fragment).not.toContain("pottery_lit");
    });

    it("takes lit on a generator only", () => {
      expect(() => effectWith("vec4 effect(Ctx c, vec4 below) { return below; }", { kind: "pointwise", lit: true })).toThrow(/lit describes a generator's own light/);
    });
  });

  it("encodes intermediate targets as x/(1+x) without float targets and decodes every read", () => {
    const p = plan([L(mesh), L(blur)], { coarse: false, floatTargets: false });
    expect(p.passes[0].target).toEqual({ format: "rgba8", mipmaps: false });
    expect(p.passes[0].fragment).toContain("pottery_e / (1.0 + pottery_e)");
    expect(screen(p).fragment).toContain("vec4 pottery_decode(vec4 c) { return vec4(c.rgb / max(1.0 - c.rgb, vec3(1.0 / 255.0)), c.a); }");
    // The author's texture() goes through the decoding wrapper.
    expect(screen(p).fragment).toContain("return pottery_texture(s, uv);");
  });

  it("writes a complete GLSL ES 3.00 fragment per pass", () => {
    for (const pass of plan([L(domainWarp), L(mesh, {}, { blend: "soft-light" }), L(bloom), L(trail), L(vignette)]).passes) {
      expect(pass.fragment.startsWith("#version 300 es\nprecision highp float;")).toBe(true);
      expect(pass.fragment).toContain("struct Ctx {");
      expect(pass.fragment).toContain("layout(std140) uniform U {");
      for (const i of pass.inputs) expect(pass.fragment).toContain(`uniform sampler2D ${i.sampler};`);
    }
  });
});

describe("shape props", () => {
  // A material reading a shape's distance and edge gradient, and a shape with its own edge.
  const lit = effectWith(
    `vec4 effect(Ctx c) {
  float d = p_shape(c);
  float e = p_shape_edge(c);
  return vec4(vec3(max(e, 0.0)), 1.0) * clamp(0.5 - d, 0.0, 1.0);
}`,
    { name: "lit", props: { shape: { type: "shape" } } },
  );
  const edged = effectWith(
    `float effect(Ctx c) { return length(c.px - c.res * 0.5) - 80.0; }
float edge(Ctx c) { return clamp((80.0 - length(c.px - c.res * 0.5)) / 80.0, 0.0, 1.0); }`,
    { name: "edged", kind: "shape" },
  );

  it("brings the named shape's code into the pass, even when the shape is hidden", () => {
    const p = plan([L(circle, {}, { id: "c", visible: false }), L(lit, { shape: "c" }, { id: "m" })]);
    expect(p.passes).toHaveLength(1);
    const f = screen(p).fragment;
    expect(f).toContain("float l1_p_shape(Ctx c) { return l0_effect(c); }");
    // The circle has no edge function: its edge gradient reads -1.
    expect(f).toContain("float l1_p_shape_edge(Ctx c) { return -1.0; }");
  });

  it("reads a shape's edge function when it has one, and 1e5 and -1 when no shape is named", () => {
    expect(screen(plan([L(edged, {}, { id: "e", visible: false }), L(lit, { shape: "e" })])).fragment).toContain("float l1_p_shape_edge(Ctx c) { return l0_edge(c); }");
    const none = screen(plan([L(lit)])).fragment;
    expect(none).toContain("float l0_p_shape(Ctx c) { return 1e5; }");
    expect(none).toContain("float l0_p_shape_edge(Ctx c) { return -1.0; }");
  });

  it("is part of the structure: naming another shape changes the key", () => {
    const a = plan([L(circle, {}, { id: "c", visible: false }), L(edged, {}, { id: "e", visible: false }), L(lit, { shape: "c" })]).key;
    const b = plan([L(circle, {}, { id: "c", visible: false }), L(edged, {}, { id: "e", visible: false }), L(lit, { shape: "e" })]).key;
    expect(a).not.toBe(b);
  });

  it("rejects a name that is not a shape without a transform, a layer naming itself, and loops", () => {
    const joined = effectWith(`float effect(Ctx c) { return min(length(c.px) - 10.0, p_with(c)); }`, { name: "joined", kind: "shape", props: { with: { type: "shape" } } });
    expect(compileError(() => plan([L(lit, { shape: "nope" })])).message).toContain('names no layer "nope"');
    expect(compileError(() => plan([L(mesh, {}, { id: "g" }), L(lit, { shape: "g" })])).message).toContain("it takes a shape");
    expect(compileError(() => plan([L(circle, {}, { id: "c", transform: { scale: 2 } }), L(lit, { shape: "c" })])).message).toContain("has a transform");
    expect(compileError(() => plan([L(joined, { with: "j" }, { id: "j" })])).message).toContain("names the layer itself");
    expect(compileError(() => plan([L(joined, { with: "b" }, { id: "a" }), L(joined, { with: "a" }, { id: "b" })])).message).toContain("shape props loop");
    expect(compileError(() => plan([L(lit, { shape: 3 })])).message).toContain("names a shape layer by its id");
  });

  it("rejects an edge function outside a shape, and _edge on a prop that is not a shape", () => {
    const stray = effectWith(`vec4 effect(Ctx c) { return vec4(0.0); }
float edge(Ctx c) { return 0.0; }`);
    expect(compileError(() => plan([L(stray)])).message).toContain("in a shape only");
    const wrong = effectWith(`vec4 effect(Ctx c) { return vec4(p_size_edge(c)); }`, { props: { size: { type: "number", default: 1, range: [0, 2] } } });
    expect(compileError(() => plan([L(wrong)])).message).toContain("only shape props have _edge");
  });
});

describe("preprocess textures", () => {
  const masked = (glsl: string) =>
    effectWith(glsl, {
      name: "masked",
      kind: "shape",
      extra: { frame: { type: "vec4" } },
      preprocess: { textures: ["field"], measure: () => null, make: async () => ({}) },
    });

  it("declares t_<name> as a sampler fed from pre:<layer>:<name>, and keys it without the layer id", () => {
    const fx = masked(`float effect(Ctx c) { return (texture(t_field, c.uv).r - 0.5) * 64.0 + x_frame.x * 0.0; }`);
    const p = plan([L(fx, {}, { id: "title" })]);
    expect(screen(p).inputs).toEqual([{ sampler: "l0_t_field", from: "pre:title:field" }]);
    expect(screen(p).fragment).toContain("uniform sampler2D l0_t_field;");
    // A preprocess texture holds plain RGBA8: the read is not decoded.
    expect(screen(p).fragment).toContain("texture(l0_t_field, c.uv)");
    expect(plan([L(fx, {}, { id: "other" })]).key).toBe(p.key);
  });

  it("rejects an unknown texture and textureLod on one", () => {
    expect(compileError(() => plan([L(masked(`float effect(Ctx c) { return texture(t_other, c.uv).r; }`))])).message).toContain('no preprocess texture named "other"');
    expect(compileError(() => plan([L(masked(`float effect(Ctx c) { return textureLod(t_field, c.uv, 1.0).r; }`))])).message).toContain("read with texture or texelFetch");
  });
});

describe("reveal: the canvas's intro, applied by the compiler", () => {
  const flat = "vec4 effect(Ctx c) { return vec4(c.uv, 0.0, 1.0); }";

  it("scales a generator's result by u_reveal for alpha, and leaves a layer without one alone", () => {
    const main = body(screen(plan([L(effectWith(flat, { reveal: "alpha" }))])).fragment);
    expect(main).toMatch(/vec4 v0 = l0_effect\(pottery_ctx\(pottery_uv\)\);\s+vec4 v1 = v0 \* u_reveal;/);
    expect(body(screen(plan([L(effectWith(flat))])).fragment)).not.toContain("u_reveal");
    expect(body(screen(plan([L(effectWith(flat, { reveal: "none" }))])).fragment)).not.toContain("u_reveal");
  });

  it("calls finish_applyReveal for radius and height, bringing the chunk in without `uses`", () => {
    const p = planTree([L(effectWith(flat, { reveal: "radius" }))], env);
    expect(screen(p).fragment).toContain("// std: finish.applyReveal");
    expect(body(screen(p).fragment)).toContain("finish_applyReveal(v0, u_reveal, FINISH_REVEAL_RADIUS, pottery_uv, u_aspect)");
    expect(body(screen(planTree([L(effectWith(flat, { reveal: "height" }))], env)).fragment)).toContain("FINISH_REVEAL_HEIGHT");
    // A registry without the chunk cannot reveal that way.
    expect(compileError(() => plan([L(effectWith(flat, { reveal: "radius" }))])).message).toContain("finish.applyReveal");
  });

  it("reveals a T2 field in its own pass, and a revealed layer keeps the canvas animated", () => {
    const p = plan([L(effectWith(flat, { tier: "T2", reveal: "alpha" }))]);
    expect(p.passes).toHaveLength(2);
    expect(body(p.passes[0].fragment)).toContain("* u_reveal");
    expect(body(screen(p).fragment)).not.toContain("u_reveal");
    expect(p.animated).toBe(true);
    expect(p.passes[0].cacheable).toBe(false);
    expect(plan([L(effectWith(flat))]).animated).toBe(false);
  });

  it("rejects reading c.reveal in an effect whose reveal the runtime applies", () => {
    const twice = effectWith("vec4 effect(Ctx c) {\n  return vec4(1.0) * c.reveal;\n}", { reveal: "alpha" });
    const e = compileError(() => plan([L(twice)]));
    expect(e.message).toContain("applies it twice");
    expect(e.line).toBe(2);
    // By hand: declare none.
    expect(() => plan([L(effectWith("vec4 effect(Ctx c) { return vec4(1.0) * c.reveal; }", { reveal: "none" }))])).not.toThrow();
    expect(() => plan([L(effectWith("vec4 effect(Ctx c, vec4 below) { return below * c.reveal; }", { kind: "pointwise" }))])).not.toThrow();
  });
});

describe("themes: a declaration checked against the GLSL", () => {
  const branches = "vec4 effect(Ctx c) {\n  return c.dark > 0.5 ? vec4(1.0) : vec4(0.0, 0.0, 0.0, 1.0);\n}";

  it("accepts c.dark with themes, in any kind", () => {
    expect(() => plan([L(effectWith(branches, { themes: { light: "ink" } }))])).not.toThrow();
    expect(() => plan([L(effectWith("vec4 effect(Ctx c, vec4 below) { return below * (1.0 - 0.2 * c.dark); }", { kind: "pointwise", themes: { light: "own" } }))])).not.toThrow();
  });

  it("rejects c.dark without themes, at the line that reads it", () => {
    const e = compileError(() => plan([L(effectWith(branches))]));
    expect(e.message).toContain('declare themes: { light: "ink" }');
    expect(e.line).toBe(2);
  });

  it("rejects themes when the GLSL never reads c.dark", () => {
    expect(compileError(() => plan([L(effectWith("vec4 effect(Ctx c) { return vec4(1.0); }", { themes: { light: "ink" } }))])).message).toContain("never reads c.dark");
  });
});

describe("budgetWhen: a configuration that weighs less than it renders", () => {
  const field = (more: object = {}) =>
    effectWith("vec4 effect(Ctx c) { return vec4(c.uv * float(p_levels), 0.0, 1.0); }", {
      tier: "T2",
      props: { levels: { type: "int", default: 2, range: [1, 2], compileTime: true } },
      budgetWhen: [{ props: { levels: 1 }, as: "T1" }],
      ...more,
    });

  it("costs the layer as its budget tier and still renders it as its tier", () => {
    const full = plan([L(field())]);
    expect(full).toMatchObject({ tier: "T2", cost: 3 });
    const light = plan([L(field(), { levels: 1 })]);
    expect(light).toMatchObject({ tier: "T2", cost: 1 });
    // Still a half-resolution field and a composite.
    expect(light.passes.map((p) => p.scale)).toEqual([0.5, 1]);
    // A value outside the range is clamped before it is matched, as the shader's constant is.
    expect(plan([L(field(), { levels: 0 })]).cost).toBe(1);
    expect(plan([L(field(), { levels: 1 }), L(field(), { levels: 2 }, { id: "b" })]).cost).toBe(4);
  });
});

describe("a gather's input: a smaller texture, its mip filter, and the color below inline", () => {
  const GLOW = `
vec4 prefilter(Ctx c, vec4 below) {
  return below * step(p_threshold, max(below.r, max(below.g, below.b)));
}
vec4 effect(Ctx c, vec4 below, sampler2D field) {
  return below + textureLod(field, c.uv, 2.0) + textureLod(field, c.uv, 4.0);
}`;
  const glow = (more: object = {}) =>
    effectWith(GLOW, {
      name: "glow",
      kind: "gather",
      tier: "T2",
      props: { threshold: { type: "number", default: 0.5, range: [0, 1] } },
      input: { scale: 0.5, mipmaps: "nearest", sharp: "inline" },
      ...more,
    });

  it("draws the layers below twice: folded into the gather's pass, and into a smaller texture through prefilter", () => {
    const p = plan([L(mesh), L(grain), L(glow(), {}, { id: "glow" })]);
    expect(p.passes).toHaveLength(2);
    expect(p.passes).toHaveLength(formula([L(mesh), L(grain), L(glow())]));
    const [field, out] = p.passes;
    expect(field).toMatchObject({ scale: 0.5, target: { format: "rgba16f", mipmaps: "nearest" }, inputs: [] });
    // The field: the stack below, then the effect's prefilter, at the pass's own coordinates.
    expect(body(field.fragment)).toMatch(/l0_effect\(pottery_ctx\(pottery_uv\)\)[\s\S]*l1_effect\(pottery_ctx\(pottery_uv\), v\d+\)[\s\S]*l2_prefilter\(pottery_ctx\(pottery_uv\), v\d+\)/);
    expect(body(field.fragment)).not.toContain("l2_effect(");
    // The screen: the same stack inline, handed to the effect as a value beside the field's sampler.
    expect(out.inputs).toEqual([{ sampler: "s0", from: "p0" }]);
    expect(body(out.fragment)).toMatch(/l1_effect\(pottery_ctx\(pottery_uv\), v\d+\);\s+vec4 v\d+ = l2_effect\(pottery_ctx\(pottery_uv\), v\d+, s0\);/);
    expect(body(out.fragment)).not.toContain("prefilter");
    // The prefilter's prop is a uniform of the field pass; the effect's reads are decoded like any gather's.
    expect(field.block.fields.some((f) => f.name === "l2_p_threshold")).toBe(true);
    expect(p.warnings).toEqual([]);
  });

  it("mixes with the inline color below for opacity, and stores the stack as it is without a prefilter", () => {
    const plain = effectWith("vec4 effect(Ctx c, vec4 below, sampler2D field) { return below + textureLod(field, c.uv, 3.0); }", { name: "plain", kind: "gather", input: { scale: 0.35, sharp: "inline" } });
    const p = plan([L(mesh), L(plain, {}, { opacity: 0.5 })]);
    expect(p.passes[0]).toMatchObject({ scale: 0.35, target: { mipmaps: "linear" } });
    expect(body(p.passes[0].fragment)).not.toContain("l1_");
    expect(body(screen(p).fragment)).toMatch(/vec4 (v\d+) = l0_effect\(pottery_ctx\(pottery_uv\)\);[\s\S]*mix\(\1, v\d+, l1_c_opacity\)/);
  });

  it("renders the layers below to a full-size texture first when they hold a gather, and says it costs a pass", () => {
    const layers = [L(mesh), L(blur), L(glow(), {}, { id: "glow" })];
    const p = plan(layers);
    expect(p.passes.map((s) => [s.id, s.scale, s.target === "screen" ? "screen" : s.target.mipmaps])).toEqual([
      ["p0", 1, false],
      ["p1", 1, false],
      ["p2", 0.5, "nearest"],
      ["screen", 1, "screen"],
    ]);
    // One more than the formula for folded layers.
    expect(p.passes).toHaveLength(formula(layers) + 1);
    // Both the field and the screen read the full-size texture: the same picture as when the layers fold in.
    expect(p.passes[2].inputs).toEqual([{ sampler: "s0", from: "p1" }]);
    expect(body(p.passes[2].fragment)).toMatch(/l2_prefilter\(pottery_ctx\(pottery_uv\), v\d+\)/);
    expect(screen(p).inputs).toEqual([
      { sampler: "s0", from: "p1" },
      { sampler: "s1", from: "p2" },
    ]);
    expect(p.warnings).toEqual([expect.objectContaining({ layer: "glow", effect: "glow", message: expect.stringContaining("one pass more") })]);
  });

  it("reads a T2 field below from its texture in both passes, without drawing it again", () => {
    const p = plan([L(domainWarp), L(glow())]);
    expect(p.passes).toHaveLength(3);
    expect(p.passes[1].inputs).toEqual([{ sampler: "s0", from: "p0" }]);
    expect(screen(p).inputs.map((i) => i.from)).toEqual(["p0", "p1"]);
  });

  it("keeps a gather without input exactly as it was, and lets one ask only for a smaller texture or another filter", () => {
    const before = plan([L(mesh), L(bloom)]);
    expect(before.passes[0]).toMatchObject({ scale: 1, target: { mipmaps: "linear" } });
    expect(body(screen(before).fragment)).toContain("l1_effect(pottery_ctx(pottery_uv), s0)");
    const small = effectWith("vec4 effect(Ctx c, sampler2D below) { return textureLod(below, c.uv, 2.0); }", { name: "small", kind: "gather", input: { scale: 0.5, mipmaps: "nearest" } });
    const p = plan([L(mesh), L(small)]);
    expect(p.passes[0]).toMatchObject({ scale: 0.5, target: { mipmaps: "nearest" } });
    expect(body(screen(p).fragment)).toContain("l1_effect(pottery_ctx(pottery_uv), s0)");
    // The structure is part of the program's key.
    expect(p.key).not.toBe(plan([L(mesh), L(effectWith("vec4 effect(Ctx c, sampler2D below) { return textureLod(below, c.uv, 2.0); }", { name: "small", kind: "gather", input: { scale: 0.5 } }))]).key);
  });

  it("checks the signature the input asks for, and where prefilter may be", () => {
    const old = "vec4 effect(Ctx c, sampler2D below) { return texture(below, c.uv); }";
    expect(compileError(() => plan([L(effectWith(old, { kind: "gather", input: { sharp: "inline" } }))])).message).toContain("vec4 effect(Ctx c, vec4 below, sampler2D field)");
    expect(compileError(() => plan([L(effectWith(GLOW, { kind: "gather", props: { threshold: { type: "number", default: 0.5, range: [0, 1] } } }))])).message).toContain("a gather writes vec4 effect(Ctx c, sampler2D below)");
    const needsInline = effectWith(`vec4 prefilter(Ctx c, vec4 below) { return below; }\n${old}`, { kind: "gather" });
    expect(compileError(() => plan([L(needsInline)])).message).toContain('declare input: { sharp: "inline" }');
    const wrong = effectWith("float prefilter(Ctx c, vec4 below) { return 1.0; }\nvec4 effect(Ctx c, vec4 below, sampler2D field) { return below; }", { kind: "gather", input: { sharp: "inline" } });
    expect(compileError(() => plan([L(wrong)])).message).toContain("vec4 prefilter(Ctx c, vec4 below)");
    // In any other kind, prefilter is just a helper's name.
    expect(() => plan([L(effectWith("float prefilter(float x) { return x; }\nvec4 effect(Ctx c) { return vec4(prefilter(c.uv.x)); }"))])).not.toThrow();
  });

  it("warns about a level that is not a whole number when one level is read at a time", () => {
    const moving = effectWith("vec4 effect(Ctx c, vec4 below, sampler2D field) {\n  return below + textureLod(field, c.uv, 2.0 + p_radius);\n}", {
      name: "moving",
      kind: "gather",
      props: { radius: { type: "number", default: 0.5, range: [0, 1] } },
      input: { scale: 0.5, mipmaps: "nearest", sharp: "inline" },
    });
    expect(plan([L(moving)]).warnings).toEqual([expect.objectContaining({ line: 2, message: expect.stringContaining("not a whole number") })]);
    expect(plan([L(glow())]).warnings).toEqual([]);
    // Blending two levels, a fraction is what the read is for.
    expect(plan([L(effectWith("vec4 effect(Ctx c, sampler2D below) { return textureLod(below, c.uv, 2.5); }", { kind: "gather", input: { mipmaps: "linear" } }))]).warnings).toEqual([]);
  });
});

describe("which passes hold edges", () => {
  const marks = (layers: LayerNode[]) => plan(layers).passes.map((p) => p.edges ?? false);
  const dots = () => effectWith("vec4 effect(Ctx c) { return vec4(step(0.5, fract(c.uv.x * 40.0))); }", { name: "dots", edges: true });

  it("marks none in a canvas of soft fields", () => {
    expect(marks([L(mesh), L(grain)])).toEqual([false]);
    expect(marks([L(mesh), L(blur)])).toEqual([false, false]);
  });

  it("marks the pass that draws a shape or an effect declared with edges, and what reads it", () => {
    expect(marks([L(mesh), L(circle)])).toEqual([true]);
    expect(marks([L(dots())])).toEqual([true]);
    expect(marks([L(dots()), L(blur)])).toEqual([true, true]);
  });

  it("leaves the soft field below an edge alone", () => {
    expect(marks([L(mesh), L(blur), L(dots())])).toEqual([false, true]);
  });
});

describe("a gather's input and the layers it folds in", () => {
  it("keeps a warp below an inline gather with the layers it moves, in both passes", () => {
    const glow = effectWith("vec4 effect(Ctx c, vec4 below, sampler2D field) { return below + textureLod(field, c.uv, 2.0); }", { name: "glow", kind: "gather", input: { scale: 0.5, sharp: "inline" } });
    const p = plan([L(mesh), L(swirl), L(glow)]);
    expect(p.passes).toHaveLength(2);
    for (const pass of p.passes) expect(body(pass.fragment)).toMatch(/vec2 (v\d+) = l1_effect\(pottery_ctx\(pottery_uv\), pottery_uv\);[\s\S]*l0_effect\(pottery_ctx\(\1\)\)/);
    expect(p.warnings).toEqual([]);
  });
});
