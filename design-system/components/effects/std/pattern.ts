import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Pattern generators: the shapes behind mesh gradients, auroras, blobs, silk, star fields and neon lines.
 * What each chunk is for, its ranges, cost and common mistakes: effects/std/REFERENCE.md in `@ptry/design-system`.
 */
export const pattern = {
  /**
   * Inverse-distance-weighted color points. `vec4 pattern_idwPoint(vec2 p, vec2 point, vec3 value, float power)`,
   * `vec3 pattern_idwBlend(vec4 sum)`
   */
  "pattern.idwPoints": {
    deps: [],
    glsl: glsl`
vec4 pattern_idwPoint(vec2 p, vec2 point, vec3 value, float power) {
  vec2 d = p - point;
  float w = 1.0 / pow(dot(d, d) + 1e-4, 0.5 * power);
  return vec4(w * value, w);
}

vec3 pattern_idwBlend(vec4 sum) {
  return sum.xyz / max(sum.w, 1e-12);
}
`,
  },

  /**
   * Sine ribbons and curtains.
   * `float pattern_ribbon(vec2 p, float y0, float amp, float freq, float phase, float width)`,
   * `float pattern_curtain(vec2 p, float y0, float amp, float freq, float phase, float height)`
   */
  "pattern.ribbon": {
    deps: [],
    glsl: glsl`
float pattern_ribbon(vec2 p, float y0, float amp, float freq, float phase, float width) {
  float a = p.x * freq + phase;
  float slope = amp * freq * cos(a);
  float d = abs(p.y - (y0 + amp * sin(a))) * inversesqrt(1.0 + slope * slope);
  return 1.0 - smoothstep(0.0, width, d);
}

float pattern_curtain(vec2 p, float y0, float amp, float freq, float phase, float height) {
  float t = (p.y - (y0 + amp * sin(p.x * freq + phase))) / height;
  return smoothstep(-0.08, 0.0, t) * (1.0 - smoothstep(0.0, 1.0, t));
}
`,
  },

  /**
   * Metaball kernels (1 − d²/r²)³. `float pattern_metaball(vec2 p, vec2 center, float radius)`,
   * `float pattern_metaballs(vec2 p, vec3 balls[8], int count)`
   */
  "pattern.metaball": {
    deps: [],
    glsl: glsl`
float pattern_metaball(vec2 p, vec2 center, float radius) {
  vec2 d = p - center;
  float x = clamp(1.0 - dot(d, d) / (radius * radius), 0.0, 1.0);
  return x * x * x;
}

float pattern_metaballs(vec2 p, vec3 balls[8], int count) {
  float sum = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= count) break;
    sum += pattern_metaball(p, balls[i].xy, balls[i].z);
  }
  return sum;
}
`,
  },

  /** Repeated trigonometric warp. `vec2 pattern_triWarp(vec2 p, int detail, float t)` */
  "pattern.triWarp": {
    deps: [],
    glsl: glsl`
vec2 pattern_triWarp(vec2 p, int detail, float t) {
  float f = 1.0;
  for (int i = 0; i < 8; i++) {
    if (i >= detail) break;
    float k = float(i);
    p.x += 0.6 / f * sin(f * p.y + t + k * 1.7);
    p.y += 0.6 / f * cos(f * p.x - 0.8 * t + k * 2.3);
    f *= 1.6;
  }
  return p;
}
`,
  },

  /** Hashed cells over a 3×3 neighbourhood. `vec2 pattern_hashCells(vec2 p, float density, float size, float phase)` */
  "pattern.hashCells": {
    deps: ["noise.hash"],
    glsl: glsl`
vec2 pattern_hashCells(vec2 p, float density, float size, float phase) {
  vec2 i = floor(p);
  vec2 f = p - i;
  ivec2 ci = ivec2(i);
  // Never draw a point smaller than about a pixel; spread its energy instead, so it does not flicker.
  float aa = 1.5 * fwidth(p.x);
  float best = 0.0;
  float id = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 o = ivec2(x, y);
      vec3 h = noise_hash33(ivec3(ci + o, 7));
      if (h.z >= density) continue;
      float level = h.z / max(density, 1e-4);
      float s0 = size * (0.4 + 0.6 * level);
      float s = max(s0, aa);
      float d = length(vec2(o) + 0.15 + 0.7 * h.xy - f);
      float v = max(1.0 - d / s, 0.0);
      v *= v * (s0 * s0) / (s * s);
      v *= 0.65 + 0.35 * sin(phase * (1.0 + 2.0 * h.x) + 6.2831853 * h.y);
      if (v > best) {
        best = v;
        id = h.x;
      }
    }
  }
  return vec2(best, id);
}
`,
  },

  /**
   * Glowing lines from a distance. `float pattern_sineDist(vec2 p, float amp, float freq, float phase)`,
   * `float pattern_curveGlow(float d, float width, float glow)`
   */
  "pattern.curveGlow": {
    deps: [],
    glsl: glsl`
float pattern_sineDist(vec2 p, float amp, float freq, float phase) {
  float a = p.x * freq + phase;
  float slope = amp * freq * cos(a);
  return (p.y - amp * sin(a)) * inversesqrt(1.0 + slope * slope);
}

float pattern_curveGlow(float d, float width, float glow) {
  float ad = abs(d);
  float aa = max(fwidth(d), 1e-6);
  float core = 1.0 - smoothstep(0.5 * width - aa, 0.5 * width + aa, ad);
  return core + glow * width / (ad + width);
}
`,
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
