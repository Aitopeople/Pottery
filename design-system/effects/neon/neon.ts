import { defineEffect, layer } from "@/lib/effects";

/**
 * Neon: a lit glass tube along a shape's outline (or filling it), drawn from the shape's signed distance as a
 * white-hot core and a colored halo that falls off in two exponentials, with an optional buzz that dims the
 * tube for a few frames at random. Reads any shape layer through `shape`: text-mask, svg-mask, a circle, a ring.
 * Spec: effect.md.
 */
export const neon = defineEffect({
  name: "neon",
  kind: "generator",
  tier: "T1",
  description: { en: "A neon tube along a shape's outline: white-hot core, colored halo, optional flicker", ko: "도형 윤곽을 따라 켜진 네온관. 하얗게 달아오른 코어, 색이 있는 헤일로, 선택적 깜빡임" },
  mood: ["night", "retro", "bold", "glow"],
  props: {
    shape: { type: "shape", description: { en: "The shape layer the tube follows", ko: "네온관이 따라가는 shape 레이어" } },
    color: { type: "color", default: "--color-primary" },
    width: { type: "number", default: 3, range: [0, 48], step: 0.5, description: { en: "Tube width in CSS px; 0 lights the whole shape", ko: "관의 굵기(CSS px). 0이면 도형 전체가 켜진다" } },
    glow: { type: "number", default: 22, range: [2, 80], step: 1, bindable: ["scroll", "intro", "pointer"], description: { en: "Halo radius in CSS px; it reaches nothing at twice this", ko: "헤일로 반지름(CSS px). 이 값의 두 배에서 0이 된다" } },
    intensity: { type: "number", default: 1, range: [0, 3], step: 0.05, bindable: ["scroll", "intro", "pointer"] },
    flicker: { type: "number", default: 0.15, range: [0, 1], step: 0.05, description: { en: "How often and how deep the tube dims", ko: "관이 어두워지는 빈도와 깊이" } },
  },
  uses: ["sdf.aastep", "color.oklab", "noise.hash"],
  glsl: /* glsl */ `
// A buzz: in a few of every fifteen steps a second, the tube dims; deterministic for a given time and seed.
float buzz(Ctx c) {
  if (p_flicker <= 0.0) return 1.0;
  int step15 = int(c.time * 15.0);
  float h = noise_hash11(step15 + int(abs(c.seed)) * 7919);
  float dip = step(1.0 - 0.18 * p_flicker, h) * (0.35 + 0.5 * p_flicker);
  float hum = 0.04 * p_flicker * noise_hash11(step15 * 3 + 1);
  return 1.0 - dip - hum;
}

vec4 effect(Ctx c) {
  float d = p_shape(c);
  // Along the outline (a tube of p_width), or the whole shape when the width is 0.
  float t = p_width > 0.0 ? abs(d) - 0.5 * p_width : d;
  float core = 1.0 - sdf_aastep(0.0, t);
  float g = max(p_glow, 1e-3);
  float o = max(t, 0.0);
  // 0.6 of the color's light beside the glass, so the tube reads against its own glow: at full strength there
  // a lit letter stood 2.1:1 over its halo, too little for text; it measures 3.5:1 now.
  float halo = 0.3 * exp(-o / (0.3 * g)) + 0.3 * exp(-o / g);
  halo *= 1.0 - smoothstep(g, 2.0 * g, o);
  float on = p_intensity * buzz(c);
  vec3 tint = color_oklabToLinear(p_color.xyz);
  // The core burns nearly to white; the halo keeps the color.
  vec3 light = (core * mix(tint, vec3(1.0), 0.85) + halo * (1.0 - core) * tint) * on;
  float a = clamp(max(core, halo) * min(on, 1.0), 0.0, 1.0);
  return vec4(light, a);
}
`,
  still: { frame: 0 },
  reveal: "alpha",
});

/** `<Neon shape="title" color="--color-primary" />` above a `<TextMask id="title" visible={false} />`. */
export const Neon = layer(neon);
