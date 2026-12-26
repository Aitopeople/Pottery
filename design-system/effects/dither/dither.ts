import { defineEffect, layer } from "@/lib/effects";

/**
 * Dither: ordered (Bayer 2×2, 4×4 or 8×8) dithering of the layers below to a palette of token colors, on a
 * grid of `pixel` CSS pixels. The palette is a ramp from its first color to its last: the lightness below,
 * placed between the first and last colors' own lightness, picks the two neighbouring colors and the Bayer
 * threshold picks one of them, so list the colors dark to light (or light to dark: the ends set the
 * direction). Two colors give the classic two-tone look. Spec: effect.md.
 */
export const dither = defineEffect({
  name: "dither",
  kind: "pointwise",
  tier: "T1",
  edges: true,
  description: { en: "Ordered Bayer dithering of the layers below to a palette of token colors", ko: "아래 레이어를 토큰 색 팔레트로 Bayer 순서 디더링한다" },
  mood: ["retro", "pixel", "graphic", "bold"],
  props: {
    colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary", "--color-primary-subtle"], min: 2, max: 8 },
    matrix: { type: "enum", options: ["2", "4", "8"], default: "4" },
    pixel: { type: "number", default: 2, range: [1, 8], step: 1 },
    contrast: { type: "number", default: 1, range: [0.5, 2], step: 0.01 },
  },
  uses: ["color.oklab", "finish.bayer"],
  glsl: /* glsl */ `
vec4 effect(Ctx c, vec4 below) {
  if (below.a <= 0.0) return vec4(0.0);
  vec3 straight = max(below.rgb / below.a, 0.0);
  // Perceptual lightness, scaled between the first and the last color's own lightness: a theme that flips
  // the tokens flips the palette too, and the image still reads light where it was light.
  int last = clamp(p_colors_count - 1, 1, 7);
  float l0 = p_colors[0].x;
  float span = p_colors[last].x - l0;
  float l = color_linearToOklab(straight).x;
  float t = clamp(((l - l0) / (abs(span) > 1e-3 ? span : 1e-3) - 0.5) * p_contrast + 0.5, 0.0, 1.0);
  int size = p_matrix == 0 ? 2 : p_matrix == 1 ? 4 : 8;
  // CSS px, rounded to whole rendered pixels: the same size on every display, and every cell as large as the next.
  float cell = max(1.0, floor(p_pixel * c.pixelRatio + 0.5));
  float threshold = finish_bayer(floor(gl_FragCoord.xy / cell), size);
  float bands = float(max(p_colors_count - 1, 1));
  float f = t * bands;
  // The last color is reached exactly at t = 1.
  int i = int(min(floor(f), bands - 1.0));
  int pick = min(i + int(step(threshold, f - float(i))), p_colors_count - 1);
  vec3 lab = p_colors[clamp(pick, 0, 7)].xyz;
  return vec4(color_oklabToLinear(lab) * below.a, below.a);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Dither colors={[…]} matrix="4" />` inside `<EffectCanvas>`, above the layers it dithers. */
export const Dither = layer(dither);
