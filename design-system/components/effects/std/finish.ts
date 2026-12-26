import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Finishing: tone mapping, dither, grain, ordered dither, halftone, vignette, edge fades and the intro reveal.
 * What each chunk is for, its ranges, cost and common mistakes: effects/std/REFERENCE.md in `@ptry/design-system`.
 */
export const finish = {
  /**
   * Tone mapping: brings light that was added up past 1 back into 0–1 without clipping. `vec3 finish_reinhard(vec3 x)`,
   * `vec3 finish_tanh(vec3 x)`, `vec3 finish_aces(vec3 x)`
   */
  "finish.tonemap": {
    deps: [],
    glsl: glsl`
vec3 finish_reinhard(vec3 x) {
  x = max(x, 0.0);
  return x / (1.0 + x);
}

vec3 finish_tanh(vec3 x) {
  // Clamped first: some drivers compute tanh through exp and overflow to NaN for large inputs.
  return tanh(clamp(x, 0.0, 10.0));
}

vec3 finish_aces(vec3 x) {
  x = max(x, 0.0);
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
`,
  },

  /**
   * The output dither: ±0.5/255 of interleaved gradient noise, added after sRGB encoding so smooth gradients do not
   * band in 8 bits. `vec3 finish_dither(vec3 c, vec2 fragCoord)`,
   * `vec4 finish_dither(vec4 premultiplied, vec2 fragCoord)`
   */
  "finish.dither": {
    deps: ["noise.ign"],
    glsl: glsl`
vec3 finish_dither(vec3 c, vec2 fragCoord) {
  return c + (noise_ign(fragCoord) - 0.5) / 255.0;
}

vec4 finish_dither(vec4 premultiplied, vec2 fragCoord) {
  return vec4(premultiplied.rgb + (noise_ign(fragCoord) - 0.5) / 255.0 * premultiplied.a, premultiplied.a);
}
`,
  },

  /**
   * Visible film grain: a per-cell random value, applied in a roughly perceptual space so it reads evenly from shadows
   * to highlights. `float finish_grain(vec2 px, float size, float seed)`,
   * `vec3 finish_applyGrain(vec3 linear, float grain, float amount)`
   */
  "finish.grain": {
    deps: ["noise.hash"],
    glsl: glsl`
float finish_grain(vec2 px, float size, float seed) {
  return noise_hash33(ivec3(ivec2(floor(px / max(size, 1.0))), int(seed))).x - 0.5;
}

vec3 finish_applyGrain(vec3 linear, float grain, float amount) {
  // In a square-root (roughly perceptual) space, so grain is as visible in shadows as in highlights.
  vec3 s = sqrt(max(linear, 0.0)) + grain * amount;
  s = max(s, 0.0);
  return s * s;
}
`,
  },

  /** Ordered (Bayer) dither thresholds for 2×2, 4×4 or 8×8 matrices. `float finish_bayer(vec2 px, int size)` */
  "finish.bayer": {
    deps: [],
    glsl: glsl`
float finish_bayer(vec2 px, int size) {
  uvec2 p = uvec2(floor(px));
  int levels = size >= 8 ? 3 : (size >= 4 ? 2 : 1);
  uint v = 0u;
  for (int k = 0; k < 3; k++) {
    if (k >= levels) break;
    uvec2 b = (p >> uint(k)) & 1u;
    v = v * 4u + (((b.x ^ b.y) << 1u) | b.y);
  }
  return (float(v) + 0.5) / float(1 << (2 * levels));
}
`,
  },

  /**
   * Halftone screens: a rotated grid of cells, each with its center (to sample the tone there) and a dot whose area
   * matches a coverage. `vec4 finish_halftoneCell(vec2 px, float size, float angle)`,
   * `float finish_halftoneDot(vec2 local, float coverage)`
   */
  "finish.halftoneCell": {
    deps: ["coord.rotate2", "sdf.aastep"],
    glsl: glsl`
vec4 finish_halftoneCell(vec2 px, float size, float angle) {
  vec2 q = coord_rotate2(px, -angle) / size;
  vec2 cell = floor(q) + 0.5;
  return vec4(q - cell, coord_rotate2(cell * size, angle));
}

float finish_halftoneDot(vec2 local, float coverage) {
  float r = sqrt(clamp(coverage, 0.0, 1.0) / 3.14159265);
  return 1.0 - sdf_aastep(r, length(local));
}
`,
  },

  /**
   * An elliptical vignette that follows the canvas shape.
   * `float finish_vignette(vec2 uv, float radius, float softness)`
   */
  "finish.vignette": {
    deps: [],
    glsl: glsl`
float finish_vignette(vec2 uv, float radius, float softness) {
  float d = length((uv - 0.5) * 2.0);
  return 1.0 - smoothstep(radius, radius + max(softness, 1e-4), d);
}
`,
  },

  /**
   * Fades the effect out toward chosen edges, so a canvas blends into the page instead of ending in a hard line.
   * `float finish_edgeFade(vec2 uv, vec4 widths)`
   */
  "finish.edgeFade": {
    deps: [],
    glsl: glsl`
float finish_edgeFade(vec2 uv, vec4 widths) {
  // widths: top, right, bottom, left, in uv, like CSS.
  vec4 w = max(widths, vec4(1e-5));
  return smoothstep(0.0, w.x, 1.0 - uv.y) * smoothstep(0.0, w.y, 1.0 - uv.x)
       * smoothstep(0.0, w.z, uv.y) * smoothstep(0.0, w.w, uv.x);
}
`,
  },

  /**
   * Applies the intro reveal (`c.reveal`, 0→1).
   * `vec4 finish_applyReveal(vec4 premultiplied, float reveal, int mode, vec2 uv, float aspect)`
   */
  "finish.applyReveal": {
    deps: ["coord.aspect"],
    glsl: glsl`
const int FINISH_REVEAL_NONE = 0;
const int FINISH_REVEAL_ALPHA = 1;
const int FINISH_REVEAL_RADIUS = 2;
const int FINISH_REVEAL_HEIGHT = 3;

vec4 finish_applyReveal(vec4 premultiplied, float reveal, int mode, vec2 uv, float aspect) {
  if (mode == FINISH_REVEAL_NONE) return premultiplied;
  float r = clamp(reveal, 0.0, 1.0);
  float m = r;
  if (mode == FINISH_REVEAL_RADIUS) {
    float corner = 0.5 * length(vec2(aspect, 1.0) / min(aspect, 1.0));
    float edge = r * (corner + 0.15);
    m = 1.0 - smoothstep(edge - 0.15, edge, length(coord_aspect(uv, aspect)));
  } else if (mode == FINISH_REVEAL_HEIGHT) {
    float edge = r * 1.15;
    m = 1.0 - smoothstep(edge - 0.15, edge, uv.y);
  }
  return premultiplied * m;
}
`,
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
