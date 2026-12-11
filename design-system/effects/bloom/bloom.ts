import { defineEffect, layer } from "@/lib/effects";

/**
 * Bloom: light from the bright parts of the layers below spills into their surroundings. The layers below are
 * drawn twice: once into this pass, sharp, as `below`, and once into a half-resolution field through
 * `prefilter`, which keeps only the light above the threshold (with a soft knee) before the field's mipmaps are
 * built, so wide dim areas do not glow. Two trilinear reads of the field's mip chain, two levels apart, make a
 * wide soft blur without any blur pass: each read blends two neighbouring levels, so the two cover levels 2–5
 * of the half-resolution field (3–6 of the canvas). `radius` moves both reads up by up to a level and a half.
 * The glow is added in linear light. Spec: effect.md.
 */
export const bloom = defineEffect({
  name: "bloom",
  kind: "gather",
  tier: "T2",
  description: { en: "A soft glow spilling from the bright parts of the layers below", ko: "아래 레이어의 밝은 부분에서 번져 나오는 부드러운 빛" },
  mood: ["glow", "dreamy", "cinematic", "neon"],
  props: {
    intensity: { type: "number", default: 1, range: [0, 3], step: 0.05, bindable: ["scroll", "intro", "pointer"] },
    threshold: { type: "number", default: 0.1, range: [0, 1], step: 0.01 },
    radius: { type: "number", default: 0.5, range: [0, 1], step: 0.05 },
  },
  uses: [],
  input: { scale: 0.5, mipmaps: "linear", sharp: "inline" },
  glsl: /* glsl */ `
// Level 2 of the half-resolution field is level 3 of the canvas: where the glow starts.
const float FIRST_LOD = 2.0;
const float KNEE = 0.1;

// Applied to every pixel as the field is written, before its mipmaps: the threshold with a quadratic soft knee,
// nothing below threshold - KNEE, a smooth start, then everything above the threshold. No ring at the edge.
vec4 prefilter(Ctx c, vec4 below) {
  float l = dot(below.rgb, vec3(0.2126, 0.7152, 0.0722));
  float soft = clamp(l - p_threshold + KNEE, 0.0, 2.0 * KNEE);
  float keep = max(soft * soft / (4.0 * KNEE), l - p_threshold) / max(l, 1e-4);
  return vec4(below.rgb * keep, below.a);
}

vec4 effect(Ctx c, vec4 below, sampler2D field) {
  // Each mip level is a wider box blur of the same light, so the levels are summed, not averaged: averaging
  // them would divide a small light source's glow by the area it spreads over and leave nothing to see. A read
  // between two levels blends them, so two reads two levels apart stand for four levels.
  float lod = FIRST_LOD + 1.5 * p_radius;
  vec3 glow = (textureLod(field, c.uv, lod).rgb + textureLod(field, c.uv, lod + 2.0).rgb) * p_intensity;
  // Light adds. Where the layers below are transparent, the glow still shows, as light over the page.
  float a = clamp(below.a + max(max(glow.r, glow.g), glow.b) * (1.0 - below.a), 0.0, 1.0);
  return vec4(below.rgb + glow, a);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Bloom intensity={1} />` inside `<EffectCanvas>`, above the layers that glow. */
export const Bloom = layer(bloom);
