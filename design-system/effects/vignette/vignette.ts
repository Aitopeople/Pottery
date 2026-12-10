import { defineEffect, layer } from "@/lib/effects";

/**
 * Vignette: an ellipse that follows the canvas shape, full strength in the middle and falling off toward the
 * corners. `darken` scales the color below toward a floor, `fade` scales it toward transparent so the page shows
 * through the corners, `tint` mixes it toward a token color. Static (T0): it renders once unless a layer below
 * moves. Spec: effect.md.
 */
export const vignette = defineEffect({
  name: "vignette",
  kind: "pointwise",
  tier: "T0",
  description: { en: "Darkens, fades or tints the layers below toward the corners", ko: "아래 레이어를 모서리 쪽으로 어둡게, 투명하게 또는 토큰 색으로 물들인다" },
  mood: ["cinematic", "focus", "calm", "editorial"],
  props: {
    mode: { type: "enum", options: ["darken", "fade", "tint"], default: "darken", compileTime: true },
    radius: { type: "number", default: 0.75, range: [0, 1.5], step: 0.01 },
    softness: { type: "number", default: 0.6, range: [0.05, 1.5], step: 0.01 },
    strength: { type: "number", default: 0.6, range: [0, 1], step: 0.01 },
    center: { type: "vec2", default: [0.5, 0.5], range: [0, 1] },
    color: { type: "color", default: "--color-surface" },
  },
  uses: ["finish.vignette", "color.oklab"],
  glsl: /* glsl */ `
const int DARKEN = 0;
const int FADE = 1;

vec4 effect(Ctx c, vec4 below) {
  // 1 inside the radius, 0 past radius + softness, around the chosen center.
  float v = finish_vignette(c.uv - p_center + 0.5, p_radius, p_softness);
  float k = mix(1.0 - p_strength, 1.0, v);
  if (p_mode == DARKEN) return vec4(below.rgb * k, below.a);
  if (p_mode == FADE) return below * k;
  // Tint: mix the straight color toward the token color in OKLab, so the falloff is even in lightness in
  // both themes (in linear light a little of a light color left over reads as a grey veil on a dark token).
  vec3 straight = below.a > 0.0 ? max(below.rgb / below.a, 0.0) : vec3(0.0);
  vec3 lab = mix(p_color.xyz, color_linearToOklab(straight), k);
  return vec4(max(color_oklabToLinear(lab), 0.0) * below.a, below.a);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Vignette strength={0.6} />` inside `<EffectCanvas>`, near the top of the stack. */
export const Vignette = layer(vignette);
