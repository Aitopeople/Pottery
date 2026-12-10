import { describe, expect, it } from "vitest";
import { defineEffect, planTree, type CompileEnv, type EffectDefinition, type LayerNode } from "@/lib/effects";
import { Swirl } from "./swirl";

// Swirl compiled with the real standard chunks, alone and in stacks, checking that it folds into passes the way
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
const self = (props: Record<string, unknown> = {}) => node(Swirl.effect as unknown as EffectDefinition, props);

describe("swirl", () => {
  it("compiles alone into 1 pass, tier T1, without warnings", () => {
    const plan = planTree([self()], env);
    expect(plan.passes).toHaveLength(1);
    expect(plan.tier).toBe("T1");
    expect(plan.warnings).toEqual([]);
  });

  it("compiles with every non-default prop value, with 8-bit targets and on a coarse pointer", () => {
    for (const target of [env, { coarse: true, floatTargets: false }]) {
      const plan = planTree([node(field), self({"mode":"polar"})], target);
      expect(plan.passes).toHaveLength(1);
      expect(plan.warnings).toEqual([]);
    }
  });

  it("folds into the shader of the layers below, and with the warps next to it into one coordinate function", () => {
    expect(planTree([node(field), self()], env).passes).toHaveLength(1);
    const plan = planTree([node(field), node(turn), self(), node(shade)], env);
    expect(plan.passes).toHaveLength(1);
  });

  it("below a gather rides in the gather's input pass; above one it adds a pass (README rule 3)", () => {
    expect(planTree([node(field), self(), node(blur)], env).passes).toHaveLength(2);
    expect(planTree([node(field), node(blur), self()], env).passes).toHaveLength(3);
  });

  it("is static unless amount is bound", () => {
    expect(planTree([node(field), self()], env).animated).toBe(false);
    expect(planTree([node(field), self({ amount: { bind: "time", speed: 0.2 } })], env).animated).toBe(true);
  });
});
