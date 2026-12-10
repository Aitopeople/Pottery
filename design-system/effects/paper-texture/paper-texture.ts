import { defineEffect, layer } from "@/lib/effects";

/**
 * Paper texture: a still sheet of paper in a token color. Fine grain from two scales of value noise, fibers as
 * thin ridges of stretched value noise in three directions, thinned by a mask so they lie scattered, and up to
 * four folds, each a crease with a lit side, a shaded side and a thin bright ridge. Everything is a small change of
 * OKLab lightness around the color, so the sheet keeps its token color. It reads nothing that changes (no time,
 * pointer, scroll or intro), so the canvas renders it once and runs no frame loop: tier T0. Spec: effect.md.
 */
export const paperTexture = defineEffect({
  name: "paper-texture",
  kind: "generator",
  tier: "T0",
  description: { en: "A still sheet of paper with grain, fibers and folds", ko: "결과 섬유와 접힌 자국이 있는 정지된 종이 한 장" },
  mood: ["warm", "crafted", "editorial", "calm"],
  props: {
    color: { type: "color", default: "--color-surface-subtle" },
    grain: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    fibers: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    folds: { type: "int", default: 2, range: [0, 4] },
    crease: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    scale: { type: "number", default: 1, range: [0.5, 2], step: 0.05 },
  },
  uses: ["coord.rotate2", "noise.hash", "noise.value2", "color.oklab"],
  glsl: /* glsl */ `
// Thin ridges of value noise stretched along one direction: 1 on a ridge, falling fast to 0 between. Short: a
// ridge runs about three noise cells along and a half across.
float strands(vec2 p, float angle, vec2 offset) {
  vec2 q = coord_rotate2(p, angle) * vec2(0.35, 2.2) + offset;
  float n = noise_value2(q);
  float ridge = 1.0 - abs(2.0 * n - 1.0);
  ridge *= ridge;
  return ridge * ridge * ridge;
}

vec4 effect(Ctx c) {
  // Texture space in CSS px, so the grain and fibers keep their size on any canvas; scale makes them coarser.
  vec2 p = c.px / p_scale;
  float s = c.seed * 17.0;

  // Grain: two scales of value noise, centred on 0.
  float grain = (noise_value2(p / 1.7 + s) - 0.5) + 0.6 * (noise_value2(p / 5.0 - s) - 0.5);

  // Fibers: ridges in three directions, bent by a slow warp shared by all three so they curl, each kept only where
  // a mask lets it through, so they lie scattered.
  vec2 bend = vec2(noise_value2(p / 40.0 + s), noise_value2(p / 40.0 - s + 9.0)) - 0.5;
  vec2 f = p / 6.0 + 3.0 * bend;
  float fib = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float mask = smoothstep(0.45, 0.8, noise_value2(p / 70.0 + vec2(13.1 * k + s, 7.7 * k)));
    fib += mask * strands(f, 1.1 + 2.1 * k + 0.3 * s, vec2(31.0 * k + s));
  }

  // Folds: lines across the sheet at seeded places and angles, alternating near vertical and near horizontal.
  // Across a fold the paper bends: the side facing the light (upper left) is lifted, the other shaded, both fading
  // with distance; on the crease itself a thin bright ridge with a shadow line beside it.
  float fold = 0.0;
  for (int i = 0; i < 4; i++) {
    if (i >= p_folds) break;
    vec2 h = noise_hash22(ivec2(int(c.seed) * 5 + i, 911));
    float a = (i % 2 == 0 ? 1.5708 : 0.0) + (h.x - 0.5) * 0.35;
    vec2 n = vec2(cos(a), sin(a));
    vec2 at = c.res * (0.25 + 0.5 * h.yx);
    float d = dot(c.px - at, n);
    float side = sign(dot(n, vec2(-0.6, 0.8)));
    fold += side * sign(d) * exp(-abs(d) / 140.0) * 0.5;
    fold += exp(-d * d / 1.2) - 0.7 * exp(-(d - 2.0 * side) * (d - 2.0 * side) / 3.0);
  }

  vec3 lab = p_color.xyz;
  // Small lightness changes around the token color: the sheet stays its color, the texture only shades it.
  // Fibers sit a little darker than the sheet, as under a raking light.
  float dL = 0.05 * p_grain * grain - 0.045 * p_fibers * fib + 0.045 * p_crease * fold;
  // On a dark sheet the same change reads stronger, so it is scaled down a little.
  dL *= mix(0.7, 1.0, smoothstep(0.3, 0.8, lab.x));
  return vec4(color_oklabToLinear(vec3(clamp(lab.x + dL, 0.0, 1.0), lab.yz)), 1.0);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<PaperTexture />` inside `<EffectCanvas>` as the bottom layer; or `blend="multiply"` over another layer. */
export const PaperTexture = layer(paperTexture);
