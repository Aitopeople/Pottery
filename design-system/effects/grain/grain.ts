import { defineEffect, layer } from "@/lib/effects";

/**
 * Film grain: a fresh random value per 1.5 px cell (CSS px), 24 times a second. Over a layer it lightens or
 * darkens that color in a roughly perceptual space (square root), so grain reads the same in shadows and
 * highlights; where nothing is below, it draws faint black and white specks over the page itself.
 * Spec: effect.md.
 */
export const grain = defineEffect({
  name: "grain",
  kind: "pointwise",
  tier: "T1",
  description: { en: "Film grain over the layers below, or over the page when nothing is below", ko: "아래 레이어 위에, 아래가 비어 있으면 페이지 위에 얹는 필름 그레인" },
  mood: ["analog", "editorial", "warm", "texture"],
  timeInputs: ["amount"],
  props: {
    amount: { type: "number", default: 0.06, range: [0, 0.3], step: 0.01, bindable: ["scroll", "intro"] },
  },
  uses: ["noise.hash"],
  glsl: /* glsl */ `
vec4 effect(Ctx c, vec4 below) {
  // Cells in CSS px, so grain keeps its size at any canvas size, display and resolution. Inputs stay non-negative
  // for the hash.
  ivec2 cell = ivec2(gl_FragCoord.xy / (1.5 * c.pixelRatio));
  int frame = int(c.time * 24.0);
  float n = noise_hash21(cell + ivec2(frame, int(abs(c.seed))) * 4096) - 0.5;

  // Over a color: shift its square root, then square it back, keeping the layer's alpha.
  vec3 straight = below.a > 0.0 ? below.rgb / below.a : vec3(0.0);
  vec3 s = max(sqrt(max(straight, 0.0)) + n * p_amount * 2.0, 0.0);
  vec4 over = vec4(s * s * below.a, below.a);

  // Over nothing: a white or black speck whose opacity is the grain's strength.
  float a = abs(n) * p_amount * 2.0;
  vec4 speck = vec4(vec3(step(0.0, n)) * a, a);
  return over + speck * (1.0 - below.a);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Grain amount={0.06} />` inside `<EffectCanvas>`, above the layers it covers. */
export const Grain = layer(grain);
