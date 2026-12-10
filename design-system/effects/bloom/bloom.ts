import { defineEffect, layer } from "@/lib/effects";

/**
 * Bloom: light from the bright parts of the layers below spills into their surroundings. The layers below
 * render to a mipmapped texture (one extra pass, the gather's); two trilinear reads of its mip chain, two
 * levels apart, make a wide soft blur without any blur pass. Each read blends two neighbouring levels, so the
 * two cover four: mip levels 3–6 of the full-resolution texture, which are levels 2–5 of a half-resolution
 * field (the plan's bloom). `radius` moves both reads up by up to a level and a half. The threshold applies
 * to the summed glow (the field cannot be thresholded before its mipmaps are built, in one gather), with a
 * soft knee; the glow is added in linear light. Spec: effect.md.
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
  glsl: /* glsl */ `
// Mip level 3 of the full-resolution input is level 2 of a half-resolution field.
const float FIRST_LOD = 3.0;
const float KNEE = 0.1;

vec4 effect(Ctx c, sampler2D below) {
  vec4 sharp = texture(below, c.uv);
  // Each mip level is a wider box blur of the same light, so the levels are summed, not averaged: averaging
  // them would divide a small light source's glow by the area it spreads over and leave nothing to see. A read
  // between two levels blends them, so two reads two levels apart stand for four levels, each counted twice.
  // A read of the mip chain is the costly part on a CPU renderer: two measured a quarter less than four.
  float lod = FIRST_LOD + 1.5 * p_radius;
  vec3 glow = 2.0 * (textureLod(below, c.uv, lod).rgb + textureLod(below, c.uv, lod + 2.0).rgb);
  // The threshold applies to the summed glow with a quadratic soft knee: nothing below threshold - KNEE,
  // a smooth start, then everything above the threshold. No ring where the glow crosses it.
  float l = dot(glow, vec3(0.2126, 0.7152, 0.0722));
  float soft = clamp(l - p_threshold + KNEE, 0.0, 2.0 * KNEE);
  float keep = max(soft * soft / (4.0 * KNEE), l - p_threshold) / max(l, 1e-4);
  glow *= keep * p_intensity * 0.5;
  // Light adds. Where the layers below are transparent, the glow still shows, as light over the page.
  float a = clamp(sharp.a + max(max(glow.r, glow.g), glow.b) * (1.0 - sharp.a), 0.0, 1.0);
  return vec4(sharp.rgb + glow, a);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Bloom intensity={1} />` inside `<EffectCanvas>`, above the layers that glow. */
export const Bloom = layer(bloom);
