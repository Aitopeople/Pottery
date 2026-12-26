import { defineEffect, layer } from "@/lib/effects";

/**
 * Bloom: light from the bright parts of the layers below spills into their surroundings. The layers below are
 * drawn twice: once into this pass, sharp, as `below`, and once into a half-resolution field through
 * `prefilter`, which keeps only the light above the threshold (with a soft knee) before the field's mipmaps are
 * built. The sharp sample also supplies the local glow. Four central and four axial reads of the field
 * form the broader halo. Two passes over a generator. Spec: effect.md.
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
    knee: { type: "number", default: 0.08, range: [0, 0.5], step: 0.01, description: { en: "Soft transition around the luminance threshold", ko: "밝기 기준 주변의 부드러운 전환 폭" } },
    radius: { type: "number", default: 0.5, range: [0, 1], step: 0.05 },
  },
  uses: [],
  input: { scale: 0.5, mipmaps: "linear", sharp: "inline" },
  glsl: /* glsl */ `
// The full-resolution input is evaluated inline. Only the glow uses this pyramid.

// Applied to every pixel as the field is written, before its mipmaps: the threshold with a quadratic soft knee,
// nothing below threshold - KNEE, a smooth start, then everything above the threshold. No ring at the edge.
vec4 prefilter(Ctx c, vec4 below) {
  float l = dot(below.rgb, vec3(0.2126, 0.7152, 0.0722));
  float knee = max(1e-5, min(p_knee, p_threshold));
  float soft = clamp(l - p_threshold + knee, 0.0, 2.0 * knee);
  float keep = max(soft * soft / (4.0 * knee), l - p_threshold) / max(l, 1e-4);
  return vec4(below.rgb * keep, below.a);
}

// Compact support over six texels. The weight and its slope reach zero together.
vec2 weight(vec2 x, float focus) {
  vec2 a = max(vec2(0.0), 1.0 - x * x * (1.0 / 9.0));
  vec2 b = a * a;
  return b * b * b * mix(vec2(1.0), b, focus);
}

vec3 halo(sampler2D field, vec2 uv, float lod, float focus) {
  vec2 grid = max(vec2(1.0), vec2(textureSize(field, int(lod))));
  vec2 p = uv * grid - 0.5;
  vec2 origin = floor(p) + 0.5;
  vec2 t = fract(p);
  vec2 a = weight(2.0 + t, focus);
  vec2 b = weight(1.0 + t, focus);
  vec2 c = weight(t, focus);
  vec2 d = weight(1.0 - t, focus);
  vec2 e = weight(2.0 - t, focus);
  vec2 f = weight(3.0 - t, focus);

  // Share the two shoulder texels between a 4x4 centre and the four axial
  // extensions. A pair of adjacent texels costs one bilinear lookup.
  vec2 u = smoothstep(0.0, 1.0, t);
  vec2 wl = c + b * (1.0 - u);
  vec2 wr = d + e * u;
  vec2 lo = (origin - 1.0 + c / wl) / grid;
  vec2 hi = (origin + 2.0 - d / wr) / grid;
  vec2 w = wr / (wl + wr);
  vec3 top = mix(textureLod(field, lo, lod).rgb, textureLod(field, vec2(hi.x, lo.y), lod).rgb, w.x);
  vec3 bottom = mix(textureLod(field, vec2(lo.x, hi.y), lod).rgb, textureLod(field, hi, lod).rgb, w.x);
  vec3 centre = mix(top, bottom, w.y);

  // The outer pairs also read a little of the next mip to soften the tail.
  // Normalize the complete kernel so a flat input stays flat at every phase.
  vec2 before = a + b * u;
  vec2 after = f + e * (1.0 - u);
  vec2 left = (origin - 1.0 - a / before) / grid;
  vec2 right = (origin + 2.0 + f / after) / grid;
  float outer = lod + 0.125;
  vec3 x = before.x * textureLod(field, vec2(left.x, uv.y), outer).rgb
         + after.x * textureLod(field, vec2(right.x, uv.y), outer).rgb;
  vec3 y = before.y * textureLod(field, vec2(uv.x, left.y), outer).rgb
         + after.y * textureLod(field, vec2(uv.x, right.y), outer).rgb;
  vec2 norm = wl + wr;
  vec2 sides = (before + after) / norm;
  return (centre + x / norm.x + y / norm.y) / (1.0 + sides.x + sides.y);
}

vec4 effect(Ctx c, vec4 below, sampler2D field) {
  if (p_intensity <= 0.0) return below;
  // Keep radii in CSS pixels even as the governor changes the size of the render target.
  vec2 size = vec2(textureSize(field, 0));
  float base = log2(max(0.01, size.x * 2.0 / max(c.res.x, 1.0)));
  float lod = clamp(floor(3.5 + base), 0.0, floor(log2(max(size.x, size.y))));
  float focus = clamp(1.0 - p_radius + 1.4 * (lod - base - 3.0), 0.0, 1.0);
  vec3 wide = halo(field, c.uv, lod, focus);
  // Preserve the gain for a flat source as the radius widens the halo.
  vec3 glow = mix(prefilter(c, below).rgb, wide, mix(0.3, 1.0, p_radius)) * p_intensity;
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
