import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Hashes and noise. Everything is built on integer PCG hashes (Jarzynski & Olano, "Hash Functions for
 * GPU Rendering", JCGT 2020; the PCG constants are O'Neill's, Apache-2.0). There is no `fract(sin(...))`
 * anywhere: it breaks on GPUs whose `sin` loses precision for large arguments.
 * What each chunk is for, its ranges, cost and common mistakes: effects/std/REFERENCE.md in `@ptry/design-system`.
 */
export const noise = {
  /**
   * Integer PCG hashes: the same input always gives the same uniform random number, on every GPU, at any coordinate
   * size. `float noise_hash11(int p) / (float p)`, `float noise_hash21(ivec2 p) / (vec2 p)`,
   * `vec2 noise_hash22(ivec2 p) / (vec2 p)`, `vec3 noise_hash33(ivec3 p)`,
   * `uint noise_pcg(uint v); uvec2 noise_pcg2d(uvec2 v); uvec3 noise_pcg3d(uvec3 v)`
   */
  "noise.hash": {
    deps: [],
    glsl: glsl`
uint noise_pcg(uint v) {
  uint state = v * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}

uvec2 noise_pcg2d(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}

uvec3 noise_pcg3d(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}

// The top 24 bits as a float in [0, 1): exact in a highp float.
float noise_unorm(uint h) { return float(h >> 8u) * (1.0 / 16777216.0); }
vec2 noise_unorm(uvec2 h) { return vec2(h >> 8u) * (1.0 / 16777216.0); }
vec3 noise_unorm(uvec3 h) { return vec3(h >> 8u) * (1.0 / 16777216.0); }

float noise_hash11(int p) { return noise_unorm(noise_pcg(uint(p))); }
float noise_hash11(float p) { return noise_unorm(noise_pcg(floatBitsToUint(p))); }
float noise_hash21(ivec2 p) { return noise_unorm(noise_pcg2d(uvec2(p)).x); }
float noise_hash21(vec2 p) { return noise_unorm(noise_pcg2d(floatBitsToUint(p)).x); }
vec2 noise_hash22(ivec2 p) { return noise_unorm(noise_pcg2d(uvec2(p))); }
vec2 noise_hash22(vec2 p) { return noise_unorm(noise_pcg2d(floatBitsToUint(p))); }
vec3 noise_hash33(ivec3 p) { return noise_unorm(noise_pcg3d(uvec3(p))); }
`,
  },

  /** Interleaved gradient noise. `float noise_ign(vec2 px)` */
  "noise.ign": {
    deps: [],
    glsl: glsl`
float noise_ign(vec2 px) {
  return fract(52.9829189 * fract(dot(floor(px), vec2(0.06711056, 0.00583715))));
}
`,
  },

  /** 2D value noise with a quintic blend. `float noise_value2(vec2 p)` */
  "noise.value2": {
    deps: ["noise.hash"],
    glsl: glsl`
float noise_value2(vec2 p) {
  vec2 cell = floor(p);
  vec2 t = p - cell;
  ivec2 corner = ivec2(cell);
  // The lattice values on the cell's left and right sides, each as (bottom, top).
  vec2 left = vec2(noise_hash21(corner), noise_hash21(corner + ivec2(0, 1)));
  vec2 right = vec2(noise_hash21(corner + ivec2(1, 0)), noise_hash21(corner + ivec2(1, 1)));
  // Perlin's quintic fade 6t^5 - 15t^4 + 10t^3: its first two derivatives are zero on the lattice.
  vec2 fade = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  vec2 across = mix(left, right, fade.x);
  return mix(across.x, across.y, fade.y);
}
`,
  },

  /**
   * 2D simplex noise: smoother and less grid-aligned than value noise, for flowing shapes and ribbons.
   * `float noise_simplex2(vec2 p)`
   */
  "noise.simplex2": {
    deps: ["noise.hash"],
    glsl: glsl`
const vec2 NOISE_SIMPLEX_GRADS[8] = vec2[8](
  vec2(1.0, 0.0), vec2(0.70710678, 0.70710678), vec2(0.0, 1.0), vec2(-0.70710678, 0.70710678),
  vec2(-1.0, 0.0), vec2(-0.70710678, -0.70710678), vec2(0.0, -1.0), vec2(0.70710678, -0.70710678));

float noise_simplexCorner(ivec2 cell, vec2 x) {
  float t = max(0.5 - dot(x, x), 0.0);
  t *= t;
  uint h = noise_pcg2d(uvec2(cell)).x >> 29u;
  return t * t * dot(NOISE_SIMPLEX_GRADS[h], x);
}

float noise_simplex2(vec2 p) {
  const float F2 = 0.36602540378;  // (sqrt(3) - 1) / 2
  const float G2 = 0.21132486541;  // (3 - sqrt(3)) / 6
  vec2 s = floor(p + (p.x + p.y) * F2);
  vec2 x0 = p - s + (s.x + s.y) * G2;
  ivec2 o = x0.x > x0.y ? ivec2(1, 0) : ivec2(0, 1);
  vec2 x1 = x0 - vec2(o) + G2;
  vec2 x2 = x0 - 1.0 + 2.0 * G2;
  ivec2 i = ivec2(s);
  float n = noise_simplexCorner(i, x0) + noise_simplexCorner(i + o, x1) + noise_simplexCorner(i + 1, x2);
  return 99.2 * n;
}
`,
  },

  /** 3D gradient (Perlin) noise. `float noise_perlin3(vec3 p)` */
  "noise.perlin3": {
    deps: ["noise.hash"],
    glsl: glsl`
const vec3 NOISE_PERLIN_GRADS[12] = vec3[12](
  vec3(1.0, 1.0, 0.0), vec3(-1.0, 1.0, 0.0), vec3(1.0, -1.0, 0.0), vec3(-1.0, -1.0, 0.0),
  vec3(1.0, 0.0, 1.0), vec3(-1.0, 0.0, 1.0), vec3(1.0, 0.0, -1.0), vec3(-1.0, 0.0, -1.0),
  vec3(0.0, 1.0, 1.0), vec3(0.0, -1.0, 1.0), vec3(0.0, 1.0, -1.0), vec3(0.0, -1.0, -1.0));

float noise_perlinCorner(ivec3 cell, vec3 x) {
  return dot(NOISE_PERLIN_GRADS[noise_pcg3d(uvec3(cell)).x % 12u], x);
}

float noise_perlin3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = p - i;
  ivec3 c = ivec3(i);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n000 = noise_perlinCorner(c, f);
  float n100 = noise_perlinCorner(c + ivec3(1, 0, 0), f - vec3(1.0, 0.0, 0.0));
  float n010 = noise_perlinCorner(c + ivec3(0, 1, 0), f - vec3(0.0, 1.0, 0.0));
  float n110 = noise_perlinCorner(c + ivec3(1, 1, 0), f - vec3(1.0, 1.0, 0.0));
  float n001 = noise_perlinCorner(c + ivec3(0, 0, 1), f - vec3(0.0, 0.0, 1.0));
  float n101 = noise_perlinCorner(c + ivec3(1, 0, 1), f - vec3(1.0, 0.0, 1.0));
  float n011 = noise_perlinCorner(c + ivec3(0, 1, 1), f - vec3(0.0, 1.0, 1.0));
  float n111 = noise_perlinCorner(c + ivec3(1, 1, 1), f - vec3(1.0, 1.0, 1.0));
  vec4 z0 = vec4(n000, n100, n010, n110);
  vec4 z1 = vec4(n001, n101, n011, n111);
  vec4 z = mix(z0, z1, u.z);
  vec2 y = mix(z.xy, z.zw, u.y);
  return mix(y.x, y.y, u.x);
}
`,
  },

  /**
   * Fractal sum of value noise. `float noise_fbm(vec2 p, int octaves)`,
   * `float noise_fbm(vec2 p, int octaves, float gain)`
   */
  "noise.fbm": {
    deps: ["noise.value2"],
    glsl: glsl`
const mat2 NOISE_FBM_ROT = mat2(0.8, 0.6, -0.6, 0.8);

float noise_fbm(vec2 p, int octaves, float gain) {
  float sum = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= octaves) break;
    sum += amp * noise_value2(p);
    norm += amp;
    p = NOISE_FBM_ROT * p * 2.03 + vec2(3.17, 1.71);
    amp *= gain;
  }
  return sum / max(norm, 1e-6);
}

float noise_fbm(vec2 p, int octaves) {
  return noise_fbm(p, octaves, 0.5);
}
`,
  },

  /**
   * One level of domain warping, f(p + amount·q(p)). `float noise_warp1(vec2 p, float amount, int octaves)`,
   * `float noise_warp1(vec2 p, float amount, int octaves, out vec2 q)`
   */
  "noise.warp1": {
    deps: ["noise.fbm"],
    glsl: glsl`
float noise_warp1(vec2 p, float amount, int octaves, out vec2 q) {
  q = vec2(noise_fbm(p, octaves), noise_fbm(p + vec2(5.2, 1.3), octaves)) * 2.0 - 1.0;
  return noise_fbm(p + amount * q, octaves);
}

float noise_warp1(vec2 p, float amount, int octaves) {
  vec2 q;
  return noise_warp1(p, amount, octaves, q);
}
`,
  },

  /**
   * Two levels of domain warping. `float noise_warp2(vec2 p, float amount, int octaves)`,
   * `float noise_warp2(vec2 p, float amount, int octaves, out vec2 q, out vec2 r)`
   */
  "noise.warp2": {
    deps: ["noise.fbm"],
    glsl: glsl`
float noise_warp2(vec2 p, float amount, int octaves, out vec2 q, out vec2 r) {
  q = vec2(noise_fbm(p, octaves), noise_fbm(p + vec2(5.2, 1.3), octaves)) * 2.0 - 1.0;
  r = vec2(noise_fbm(p + amount * q + vec2(1.7, 9.2), octaves),
           noise_fbm(p + amount * q + vec2(8.3, 2.8), octaves)) * 2.0 - 1.0;
  return noise_fbm(p + amount * r, octaves);
}

float noise_warp2(vec2 p, float amount, int octaves) {
  vec2 q, r;
  return noise_warp2(p, amount, octaves, q, r);
}
`,
  },

  /**
   * Cellular (Worley) noise over the 3×3 neighbouring cells. `vec3 noise_voronoi(vec2 p, float jitter, float phase)`
   */
  "noise.voronoi": {
    deps: ["noise.hash"],
    glsl: glsl`
vec3 noise_voronoi(vec2 p, float jitter, float phase) {
  vec2 i = floor(p);
  vec2 f = p - i;
  ivec2 ci = ivec2(i);
  float f1 = 8.0;
  float f2 = 8.0;
  float id = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 o = ivec2(x, y);
      vec2 h = noise_hash22(ci + o);
      vec2 d = vec2(o) + 0.5 + 0.5 * jitter * sin(phase + 6.2831853 * h) - f;
      float dd = dot(d, d);
      if (dd < f1) {
        f2 = f1;
        f1 = dd;
        id = h.x;
      } else if (dd < f2) {
        f2 = dd;
      }
    }
  }
  return vec3(sqrt(f1), sqrt(f2), id);
}
`,
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
