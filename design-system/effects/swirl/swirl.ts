import { defineEffect, layer } from "@/lib/effects";

/**
 * Swirl: turns the layers below around a center by an angle that is largest at the center and falls to zero
 * at `radius`, like stirred paint. `polar` mode instead wraps the layers below around the center: their
 * horizontal axis becomes the angle and their vertical axis the distance, with `amount` twisting the result.
 * A warp, folded into the shader of the layers below. Static unless `amount` is bound. Spec: effect.md.
 */
export const swirl = defineEffect({
  name: "swirl",
  kind: "warp",
  tier: "T1",
  description: { en: "Twists the layers below around a center, or wraps them into polar coordinates", ko: "아래 레이어를 한 점을 중심으로 비틀거나 극좌표로 감는다" },
  mood: ["psychedelic", "playful", "bold", "motion"],
  props: {
    mode: { type: "enum", options: ["swirl", "polar"], default: "swirl", compileTime: true },
    amount: { type: "number", default: 1.5, range: [-6, 6], step: 0.05, bindable: ["time", "pointer", "scroll", "intro"] },
    radius: { type: "number", default: 0.6, range: [0.05, 1.5], step: 0.01 },
    center: { type: "vec2", default: [0.5, 0.5], range: [0, 1] },
  },
  uses: ["coord.aspect", "coord.rotate2", "coord.polar"],
  glsl: /* glsl */ `
const int SWIRL = 0;
const float TAU = 6.2831853;

vec2 effect(Ctx c, vec2 uv) {
  vec2 o = coord_aspect(p_center, c.aspect);
  vec2 d = coord_aspect(uv, c.aspect) - o;
  if (p_mode == SWIRL) {
    // A smooth falloff (1 - r/R)², so the edge of the swirl leaves the image untouched without a seam.
    float f = 1.0 - clamp(length(d) / p_radius, 0.0, 1.0);
    return coord_aspectInverse(o + coord_rotate2(d, p_amount * f * f), c.aspect);
  }
  // Polar: angle → x, distance / radius → y, twisted by amount. Around one turn x runs 0 → 1 → 0, a
  // mirror, so the layers below meet themselves without a seam.
  vec2 ra = coord_polar(d);
  float turn = fract(ra.y / TAU + 0.5 + p_amount * 0.1 * ra.x / p_radius);
  float x = 1.0 - abs(2.0 * turn - 1.0);
  return vec2(x, clamp(ra.x / p_radius, 0.0, 1.0));
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Swirl amount={1.5} />` inside `<EffectCanvas>`, above the layers it twists. */
export const Swirl = layer(swirl);
