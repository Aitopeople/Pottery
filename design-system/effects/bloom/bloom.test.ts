import { describe, expect, it } from "vitest";
import { defineEffect, planTree, type CompileEnv, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { Bloom } from "./bloom";

// Bloom compiled with the real standard chunks, alone and in stacks, checking that it folds into passes the way
// the effects README says ("How a tree becomes passes"). Test-only layers stand in for the other kinds.

const field = defineEffect({
  name: "test-field",
  kind: "generator",
  tier: "T1",
  description: { en: "Test field", ko: "테스트 필드" },
  glsl: "vec4 effect(Ctx c) { return vec4(c.uv, 0.5, 1.0); }",
});
const turn = defineEffect({
  name: "test-turn",
  kind: "warp",
  tier: "T1",
  description: { en: "Test warp", ko: "테스트 워프" },
  glsl: "vec2 effect(Ctx c, vec2 uv) { return uv.yx; }",
});
const blur = defineEffect({
  name: "test-blur",
  kind: "gather",
  tier: "T1",
  description: { en: "Test gather", ko: "테스트 개더" },
  glsl: "vec4 effect(Ctx c, sampler2D below) { return 0.5 * (texture(below, c.uv) + texture(below, c.uv + 0.01)); }",
});
const shade = defineEffect({
  name: "test-shade",
  kind: "pointwise",
  tier: "T0",
  description: { en: "Test pointwise", ko: "테스트 포인트와이즈" },
  glsl: "vec4 effect(Ctx c, vec4 below) { return below * 0.5; }",
});

const env: CompileEnv = { coarse: false, floatTargets: true };
let n = 0;
const node = (effect: EffectDefinition, props: Record<string, unknown> = {}): LayerNode => ({
  id: `l${n++}`,
  effect,
  props,
  common: { blend: "normal", opacity: 1, visible: true },
});
const self = (props: Record<string, unknown> = {}) => node(Bloom.effect as unknown as EffectDefinition, props);

describe("bloom", () => {
  it("compiles alone into 2 passes, tier T2, without warnings", () => {
    const plan = planTree([self()], env);
    expect(plan.passes).toHaveLength(2);
    expect(plan.tier).toBe("T2");
    expect(plan.warnings).toEqual([]);
  });

  it("compiles with every non-default prop value, with 8-bit targets and on a coarse pointer", () => {
    for (const target of [env, { coarse: true, floatTargets: false }]) {
      const plan = planTree([node(field), self({ radius: 1, intensity: 1.4, threshold: 0.18, knee: 0.06 })], target);
      expect(plan.passes).toHaveLength(2);
      expect(plan.warnings).toEqual([]);
    }
  });

  it("adds exactly one pass: what is below renders to a texture first", () => {
    const plan = planTree([node(field), self()], env);
    expect(plan.passes).toHaveLength(2);
    expect(plan.passes[1].inputs).toEqual([{ sampler: "s0", from: plan.passes[0].id }]);
    expect(plan.passes[0].target).toEqual({ format: "rgba16f", mipmaps: "linear" });
    // Pointwise layers above it fold into its pass.
    expect(planTree([node(field), self(), node(shade)], env).passes).toHaveLength(2);
  });

  it("with a warp below folds the warp into its input; with a warp above it adds one more pass (rule 3)", () => {
    expect(planTree([node(field), node(turn), self()], env).passes).toHaveLength(2);
    const above = planTree([node(field), self(), node(turn)], env);
    expect(above.passes).toHaveLength(3);
    // The warp samples the gather's output: its pass reads the pass that holds the gather.
    expect(above.passes[2].inputs).toEqual([{ sampler: "s0", from: above.passes[1].id }]);
  });

  it("over another gather, renders what is below to a texture first and says so (one pass more)", () => {
    const plan = planTree([node(field), node(blur), self()], env);
    expect(plan.passes).toHaveLength(4);
    expect(plan.warnings.map((w) => w.message).join("\n")).toMatch(/one pass more/);
  });

  it("draws a thresholded half-resolution field with mipmaps, and keeps the image below sharp in its own pass", () => {
    const plan = planTree([node(field), self()], env);
    expect(plan.cost).toBe(1 + 3);
    const [fieldPass, screen] = plan.passes;
    expect(fieldPass).toMatchObject({ scale: 0.5, target: { mipmaps: "linear" } });
    // The threshold applies as the field is written, before its mipmaps are built.
    expect(fieldPass.fragment).toMatch(/_prefilter\(pottery_ctx/);
    const body = screen.fragment.slice(screen.fragment.indexOf("// layer"));
    // The local glow reuses the sharp source. Four central and four axial
    // reads reach the pass limit even before another filter is added.
    expect(body.match(/pottery_textureLod\(/g)).toHaveLength(8);
    expect(body).toContain("l1_prefilter(c, below)");
    expect(body.match(/l1_halo\(field,/g)).toHaveLength(1);
    expect(body).toContain("l1_weight(");
    expect(body).toContain("1.0 - l1_p_radius");
    expect(body).not.toMatch(/pottery_texture\(/);
  });
});
