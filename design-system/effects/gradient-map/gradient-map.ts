import { defineEffect, layer } from "@/lib/effects";

/**
 * Gradient map: reads the perceptual lightness (OKLab L) of the color below and replaces the color with that
 * position on a ramp of token colors (up to 8 stops), keeping the coverage below. Two stops make a duotone.
 * `low` and `high` set which lightness maps to the ends of the ramp. Shadows take the darker end of the ramp in
 * every theme: tokens such as the inverse surface trade places in a dark one. Static (T0). Spec: effect.md.
 */
export const gradientMap = defineEffect({
  name: "gradient-map",
  kind: "pointwise",
  tier: "T0",
  description: { en: "Recolors the layers below by lightness along a ramp of token colors; two stops make a duotone", ko: "아래 레이어를 밝기에 따라 토큰 색 램프로 다시 칠한다. 정지점 두 개면 듀오톤" },
  mood: ["bold", "editorial", "brand", "graphic"],
  props: {
    stops: {
      type: "ramp",
      default: [
        { color: "--color-surface-inverse", at: 0 },
        { color: "--color-primary", at: 0.55 },
        { color: "--color-primary-subtle", at: 1 },
      ],
      min: 2,
      max: 8,
    },
    low: { type: "number", default: 0, range: [0, 1], step: 0.01 },
    high: { type: "number", default: 1, range: [0, 1], step: 0.01 },
    stepped: { type: "boolean", default: false },
    invert: { type: "boolean", default: false, description: { en: "A negative: shadows take the lighter end of the ramp", ko: "네거티브. 어두운 곳이 램프의 밝은 끝 색을 받는다" } },
  },
  uses: ["color.oklab", "color.ramp"],
  glsl: /* glsl */ `
vec4 effect(Ctx c, vec4 below) {
  if (below.a <= 0.0) return vec4(0.0);
  vec3 straight = max(below.rgb / below.a, 0.0);
  float lightness = color_linearToOklab(straight).x;
  // low == high would divide by zero: treat it as a hard threshold.
  float t = clamp((lightness - p_low) / max(p_high - p_low, 1e-3), 0.0, 1.0);
  // The darker end belongs to the shadows, whichever way the theme's colors make the ramp run.
  int last = clamp(p_stops_count - 1, 0, 7);
  if ((p_stops[last].x < p_stops[0].x) != p_invert) t = 1.0 - t;
  vec3 lab = color_ramp(t, p_stops, p_stops_count, p_stepped);
  return vec4(color_oklabToLinear(lab) * below.a, below.a);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<GradientMap stops={[…]} />` inside `<EffectCanvas>`, above the layers it recolors. */
export const GradientMap = layer(gradientMap);
