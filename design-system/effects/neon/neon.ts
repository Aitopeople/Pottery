import { defineEffect, layer } from "@/lib/effects";

/**
 * Neon: a lit glass tube along a shape's outline (or filling it), drawn from the shape's signed distance as a
 * white-hot core and a colored halo that falls off in two exponentials, with a seeded, smooth dip in
 * brightness. Reads any shape layer through `shape`: text-mask, svg-mask, a circle, a ring.
 * Spec: effect.md.
 */
export const neon = defineEffect({
  name: "neon",
  kind: "generator",
  tier: "T1",
  edges: true,
  description: { en: "A neon tube along a shape's outline: white-hot core, colored halo, optional flicker", ko: "도형 윤곽을 따라 켜진 네온관. 하얗게 달아오른 코어, 색이 있는 헤일로, 선택적 깜빡임" },
  mood: ["night", "retro", "bold", "glow"],
  timeInputs: ["flicker"],
  props: {
    shape: { type: "shape", description: { en: "The shape layer the tube follows", ko: "네온관이 따라가는 shape 레이어" } },
    color: { type: "color", default: "--color-primary" },
    width: { type: "number", default: 3, range: [0, 48], step: 0.5, description: { en: "Tube width in CSS px; 0 lights the whole shape", ko: "관의 굵기(CSS px). 0이면 도형 전체가 켜진다" } },
    glow: { type: "number", default: 22, range: [2, 80], step: 1, bindable: ["scroll", "intro", "pointer"], description: { en: "Halo radius in CSS px; it reaches nothing at twice this", ko: "헤일로 반지름(CSS px). 이 값의 두 배에서 0이 된다" } },
    intensity: { type: "number", default: 1, range: [0, 3], step: 0.05, bindable: ["scroll", "intro", "pointer"] },
    flicker: { type: "number", default: 0.15, range: [0, 1], step: 0.05, description: { en: "Depth of the smooth, gentle dip", ko: "빛이 부드럽게 어두워지는 정도" } },
  },
  uses: ["sdf.aastep", "color.oklab", "noise.hash"],
  glsl: /* glsl */ `
// Each half-second has its own dip depth. The envelope starts and ends at full brightness.
float buzz(Ctx c) {
  if (p_flicker <= 0.0) return 1.0;
  // At most one gentle dip per half-second, with smooth joins between seeded envelopes.
  float phase = c.time * 2.0;
  float h = noise_hash11(int(floor(phase)) + int(abs(c.seed)) * 7919);
  float window = sin(3.14159265 * fract(phase));
  float dip = smoothstep(0.42, 1.0, h) * p_flicker * 0.26;
  return 1.0 - dip * window * window;
}

vec4 effect(Ctx c) {
  float d = p_shape(c);
  // Along the outline (a tube of p_width), or the whole shape when the width is 0.
  float t = p_width > 0.0 ? abs(d) - 0.5 * p_width : d;
  float core = 1.0 - sdf_aastep(0.0, t);
  float g = max(p_glow, 1e-3);
  float o = max(t, 0.0);
  // Keep the broad wall reflection dim, with a narrower aura around the glass.
  float halo = 0.26 * exp(-o / (0.12 * g)) + 0.085 * exp(-o / (0.68 * g));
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
  lit: true,
});

/** `<Neon shape="title" color="--color-primary" />` above a `<TextMask id="title" visible={false} />`. */
export const Neon = layer(neon);
