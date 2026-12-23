import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Color: OKLab ↔ linear ↔ sRGB, ramps, palettes, hue rotation and the eight blend modes. Gradients mix in
 * OKLab, light adds in linear RGB, output is sRGB; the CPU side is `runtime/color.ts`.
 * What each chunk is for, its ranges, cost and common mistakes: effects/std/REFERENCE.md in `@ptry/design-system`.
 */
export const color = {
  /**
   * OKLab ↔ linear RGB ↔ sRGB with the exact sRGB transfer curves (not pow 2.2), plus OKLCh.
   * `float|vec3 color_srgbToLinear(c); float|vec3 color_linearToSrgb(c)`,
   * `vec3 color_linearToOklab(vec3 rgb); vec3 color_oklabToLinear(vec3 lab)`,
   * `vec3 color_srgbToOklab(vec3 srgb); vec3 color_oklabToSrgb(vec3 lab)`,
   * `vec3 color_oklabToOklch(vec3 lab); vec3 color_oklchToOklab(vec3 lch)`
   */
  "color.oklab": {
    deps: [],
    glsl: glsl`
float color_srgbToLinear(float c) {
  return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4);
}
vec3 color_srgbToLinear(vec3 c) {
  return vec3(color_srgbToLinear(c.r), color_srgbToLinear(c.g), color_srgbToLinear(c.b));
}

float color_linearToSrgb(float c) {
  c = max(c, 0.0);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * pow(c, 1.0 / 2.4) - 0.055;
}
vec3 color_linearToSrgb(vec3 c) {
  return vec3(color_linearToSrgb(c.r), color_linearToSrgb(c.g), color_linearToSrgb(c.b));
}

// Each mat3 below is written with the matrix rows as its columns, and applied as v * M.
const mat3 COLOR_LINEAR_TO_LMS = mat3(
  0.4122214708, 0.5363325363, 0.0514459929,
  0.2119034982, 0.6806995451, 0.1073969566,
  0.0883024619, 0.2817188376, 0.6299787005);
const mat3 COLOR_LMS_TO_OKLAB = mat3(
  0.2104542553, 0.7936177850, -0.0040720468,
  1.9779984951, -2.4285922050, 0.4505937099,
  0.0259040371, 0.7827717662, -0.8086757660);
const mat3 COLOR_OKLAB_TO_LMS = mat3(
  1.0, 0.3963377774, 0.2158037573,
  1.0, -0.1055613458, -0.0638541728,
  1.0, -0.0894841775, -1.2914855480);
const mat3 COLOR_LMS_TO_LINEAR = mat3(
  4.0767416621, -3.3077115913, 0.2309699292,
  -1.2684380046, 2.6097574011, -0.3413193965,
  -0.0041960863, -0.7034186147, 1.7076147010);

vec3 color_linearToOklab(vec3 rgb) {
  vec3 lms = rgb * COLOR_LINEAR_TO_LMS;
  lms = sign(lms) * pow(abs(lms), vec3(1.0 / 3.0));
  return lms * COLOR_LMS_TO_OKLAB;
}

vec3 color_oklabToLinear(vec3 lab) {
  vec3 lms = lab * COLOR_OKLAB_TO_LMS;
  return (lms * lms * lms) * COLOR_LMS_TO_LINEAR;
}

vec3 color_srgbToOklab(vec3 srgb) { return color_linearToOklab(color_srgbToLinear(srgb)); }
vec3 color_oklabToSrgb(vec3 lab) { return color_linearToSrgb(color_oklabToLinear(lab)); }

vec3 color_oklabToOklch(vec3 lab) { return vec3(lab.x, length(lab.yz), atan(lab.z, lab.y)); }
vec3 color_oklchToOklab(vec3 lch) { return vec3(lch.x, lch.y * cos(lch.z), lch.y * sin(lch.z)); }
`,
  },

  /**
   * A color ramp of up to 8 stops in OKLab, smooth or stepped.
   * `vec3 color_ramp(float t, vec4 stops[8], int count, bool stepped)`,
   * `vec3 color_rampLch(float t, vec4 stops[8], int count)`
   */
  "color.ramp": {
    deps: ["color.oklab"],
    glsl: glsl`
vec3 color_ramp(float t, vec4 stops[8], int count, bool stepped) {
  vec3 col = stops[0].xyz;
  for (int i = 1; i < 8; i++) {
    if (i >= count) break;
    vec4 a = stops[i - 1];
    vec4 b = stops[i];
    if (stepped) {
      col = t >= b.w ? b.xyz : col;
    } else {
      float k = clamp((t - a.w) / max(b.w - a.w, 1e-6), 0.0, 1.0);
      col = t >= a.w ? mix(a.xyz, b.xyz, k) : col;
    }
  }
  return col;
}

vec3 color_rampLch(float t, vec4 stops[8], int count) {
  return color_oklchToOklab(color_ramp(t, stops, count, false));
}
`,
  },

  /** A palette from four vec3. `vec3 color_cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d)` */
  "color.cosinePalette": {
    deps: [],
    glsl: glsl`
vec3 color_cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
  return a + b * cos(6.28318531 * (c * t + d));
}
`,
  },

  /**
   * Rotates the hue in OKLab, keeping lightness and chroma, so a rotated color stays as light as it was.
   * `vec3 color_hueRotate(vec3 lab, float angle)`, `vec3 color_hueRotateLinear(vec3 rgb, float angle)`
   */
  "color.hueRotate": {
    deps: ["color.oklab"],
    glsl: glsl`
vec3 color_hueRotate(vec3 lab, float angle) {
  float s = sin(angle), k = cos(angle);
  return vec3(lab.x, k * lab.y - s * lab.z, s * lab.y + k * lab.z);
}

vec3 color_hueRotateLinear(vec3 rgb, float angle) {
  return color_oklabToLinear(color_hueRotate(color_linearToOklab(rgb), angle));
}
`,
  },

  /**
   * The eight layer blend modes in linear RGB, composited source-over.
   * `vec4 color_blend(vec4 below, vec4 above, int mode)`, `vec3 color_blendMode(vec3 cb, vec3 cs, int mode)`
   */
  "color.blend": {
    deps: ["color.oklab"],
    glsl: glsl`
const int COLOR_BLEND_NORMAL = 0;
const int COLOR_BLEND_MULTIPLY = 1;
const int COLOR_BLEND_SCREEN = 2;
const int COLOR_BLEND_OVERLAY = 3;
const int COLOR_BLEND_SOFT_LIGHT = 4;
const int COLOR_BLEND_ADD = 5;
const int COLOR_BLEND_DIFFERENCE = 6;
const int COLOR_BLEND_COLOR = 7;

vec3 color_blendMode(vec3 cb, vec3 cs, int mode) {
  if (mode == COLOR_BLEND_MULTIPLY) return cb * cs;
  if (mode == COLOR_BLEND_ADD) return cb + cs;
  if (mode == COLOR_BLEND_DIFFERENCE) return abs(cb - cs);
  if (mode == COLOR_BLEND_COLOR) {
    vec3 lb = color_linearToOklab(cb);
    vec3 ls = color_linearToOklab(cs);
    return max(color_oklabToLinear(vec3(lb.x, ls.yz)), 0.0);
  }
  // The remaining modes are defined on 0–1.
  vec3 b = clamp(cb, 0.0, 1.0);
  vec3 s = clamp(cs, 0.0, 1.0);
  if (mode == COLOR_BLEND_SCREEN) return b + s - b * s;
  if (mode == COLOR_BLEND_OVERLAY) {
    return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b));
  }
  if (mode == COLOR_BLEND_SOFT_LIGHT) {
    vec3 d = mix(((16.0 * b - 12.0) * b + 4.0) * b, sqrt(b), step(0.25, b));
    return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (d - b), step(0.5, s));
  }
  return cs;
}

vec4 color_blend(vec4 below, vec4 above, int mode) {
  vec3 cb = below.rgb / max(below.a, 1e-6);
  vec3 cs = above.rgb / max(above.a, 1e-6);
  vec3 mixed = (1.0 - below.a) * cs + below.a * color_blendMode(cb, cs, mode);
  return vec4(above.a * mixed + (1.0 - above.a) * below.rgb, above.a + below.a * (1.0 - above.a));
}
`,
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
