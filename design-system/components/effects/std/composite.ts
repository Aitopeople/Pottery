import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Compositing between passes: mip bloom, B-spline upsampling of low-resolution fields, HDR in 8 bits.
 * What each chunk is for, its ranges, cost and common mistakes: effects/std/REFERENCE.md in `@ptry/design-system`.
 */
export const composite = {
  /**
   * Cheap bloom: four reads of a mipmapped field at LOD 2–5, each level weighing √2 times the one before it (0.14,
   * 0.20, 0.28, 0.39). `vec3 composite_mipBloom(sampler2D field, vec2 uv)`
   */
  "composite.mipBloom": {
    deps: [],
    glsl: glsl`
vec3 composite_mipBloom(sampler2D field, vec2 uv) {
  // LOD 2 to 5. Each level is twice as wide as the one before and weighs sqrt(2) times as much: between equal
  // weights (a flat halo) and doubling (nearly all of the glow in the widest level). Normalized: 1, sqrt(2), 2 and
  // 2 sqrt(2) over their sum, 3 + 3 sqrt(2).
  return 0.13807 * textureLod(field, uv, 2.0).rgb
       + 0.19526 * textureLod(field, uv, 3.0).rgb
       + 0.27614 * textureLod(field, uv, 4.0).rgb
       + 0.39053 * textureLod(field, uv, 5.0).rgb;
}
`,
  },

  /**
   * Smooth upsampling of a low-resolution field with a cubic B-spline in four bilinear reads.
   * `vec4 composite_bicubicUp(sampler2D tex, vec2 uv)`
   */
  "composite.bicubicUp": {
    deps: [],
    glsl: glsl`
// The cubic B-spline with evenly spaced knots over the 4 x 4 texels around the sample, on both axes at once. At fraction t between
// two texel centres the four texels of an axis weigh (1-t)^3/6, 2/3 - t^2(2-t)/2, 2/3 - (1-t)^2(1+t)/2 and
// t^3/6. A bilinear read between two neighbouring texels returns their weighted mean, so each pair of texels
// needs one read: placed between the two in proportion to their weights, and weighted by their sum.
vec4 composite_bicubicUp(sampler2D tex, vec2 uv) {
  vec2 texels = vec2(textureSize(tex, 0));
  vec2 at = uv * texels - 0.5;
  vec2 below = floor(at);
  vec2 t = at - below;
  vec2 s = 1.0 - t;
  vec2 nearOuter = s * s * s / 6.0;
  vec2 farOuter = t * t * t / 6.0;
  // The far pair's share of each axis; the near pair has the rest.
  vec2 farShare = farOuter + 2.0 / 3.0 - 0.5 * s * s * (1.0 + t);
  vec2 near = (below + 0.5 - nearOuter / (1.0 - farShare)) / texels;
  vec2 far = (below + 1.5 + farOuter / farShare) / texels;
  vec4 lower = mix(textureLod(tex, near, 0.0), textureLod(tex, vec2(far.x, near.y), 0.0), farShare.x);
  vec4 upper = mix(textureLod(tex, vec2(near.x, far.y), 0.0), textureLod(tex, far, 0.0), farShare.x);
  return mix(lower, upper, farShare.y);
}
`,
  },

  /**
   * Stores light above 1 in an 8-bit buffer as x/(1+x) and reads it back. `vec4 composite_encodeHdr8(vec4 c)`,
   * `vec4 composite_decodeHdr8(vec4 e)`
   */
  "composite.encodeHdr8": {
    deps: [],
    glsl: glsl`
vec4 composite_encodeHdr8(vec4 c) {
  vec3 x = max(c.rgb, 0.0);
  return vec4(x / (1.0 + x), c.a);
}

vec4 composite_decodeHdr8(vec4 e) {
  vec3 y = min(e.rgb, 0.996);
  return vec4(y / (1.0 - y), e.a);
}
`,
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
