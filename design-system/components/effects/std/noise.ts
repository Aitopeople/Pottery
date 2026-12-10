import { glsl, type ChunkSource } from "./glsl";
import type { ChunkId } from "./index";

/**
 * Hashes and noise. Everything is built on integer PCG hashes (Jarzynski & Olano, "Hash Functions for
 * GPU Rendering", JCGT 2020; the PCG constants are O'Neill's, Apache-2.0). There is no `fract(sin(...))`
 * anywhere: it breaks on GPUs whose `sin` loses precision for large arguments.
 */
export const noise = {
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
    doc: {
      summary: {
        en: "Integer PCG hashes: the same input always gives the same uniform random number, on every GPU, at any coordinate size. The base of every other noise.",
        ko: "정수 PCG 해시. 같은 입력이면 어느 GPU에서든, 좌표가 아무리 커도 같은 균등 난수를 낸다. 다른 노이즈는 모두 이것 위에 있다.",
      },
      signatures: [
        "float noise_hash11(int p) / (float p)",
        "float noise_hash21(ivec2 p) / (vec2 p)",
        "vec2 noise_hash22(ivec2 p) / (vec2 p)",
        "vec3 noise_hash33(ivec3 p)",
        "uint noise_pcg(uint v); uvec2 noise_pcg2d(uvec2 v); uvec3 noise_pcg3d(uvec3 v)",
      ],
      params: [
        {
          name: "p",
          range: "any",
          text: {
            en: "Integer overloads hash a lattice cell: pass `ivec2(floor(x))`. Float overloads hash the exact bits, so 0.5 and 0.50001 are unrelated: use them for seeds and ids, not for continuous coordinates.",
            ko: "정수 오버로드는 격자 칸을 해시한다. `ivec2(floor(x))`를 넘긴다. 실수 오버로드는 비트를 그대로 해시하므로 0.5와 0.50001은 전혀 다른 값이 된다. 연속 좌표가 아니라 시드와 id에 쓴다.",
          },
        },
      ],
      returns: { range: "[0, 1)", text: { en: "Uniform random numbers, 24 bits each.", ko: "균등 분포 난수. 성분마다 24비트." } },
      ops: { en: "4–8 integer multiply-adds and shifts", ko: "정수 곱셈·덧셈과 시프트 4–8회" },
      example: {
        kind: "generator",
        glsl: glsl`ivec2 cell = ivec2(floor(c.px / 8.0));
vec2 h = noise_hash22(cell + ivec2(int(c.seed)));
return vec4(h, noise_hash11(int(c.seed)), 1.0);`,
      },
      mistakes: [
        { en: "Writing `fract(sin(dot(p, k)) * 43758.5)` instead: the compiler rejects it, and it bands on mobile GPUs.", ko: "`fract(sin(dot(p, k)) * 43758.5)`를 쓴다. 컴파일러가 거부하고, 모바일 GPU에서 무늬가 깨진다." },
        { en: "Hashing a continuous float (`noise_hash21(c.uv)`): every pixel gets unrelated noise that flickers with the canvas size. Hash `floor` of the coordinate.", ko: "연속 실수(`noise_hash21(c.uv)`)를 해시한다. 픽셀마다 무관한 값이 나오고 캔버스 크기가 바뀌면 깜박인다. 좌표의 `floor`를 해시한다." },
        { en: "Forgetting the seed: two canvases of the same effect then look identical. Add `int(c.seed)` to the cell.", ko: "시드를 빼먹으면 같은 효과의 두 캔버스가 똑같아진다. 칸에 `int(c.seed)`를 더한다." },
      ],
      credit: "PCG hash after Jarzynski & Olano, JCGT 9(3) 2020 (pcg, pcg2d, pcg3d); constants from M. O'Neill's PCG, Apache-2.0.",
    },
  },

  "noise.ign": {
    deps: [],
    glsl: glsl`
float noise_ign(vec2 px) {
  return fract(52.9829189 * fract(dot(floor(px), vec2(0.06711056, 0.00583715))));
}
`,
    doc: {
      summary: {
        en: "Interleaved gradient noise: a per-pixel threshold with no visible clumps, for dither and for jittering sample positions.",
        ko: "인터리브드 그라디언트 노이즈. 뭉침이 보이지 않는 픽셀 단위 임곗값으로, 디더와 샘플 위치 흔들기에 쓴다.",
      },
      signatures: ["float noise_ign(vec2 px)"],
      params: [{ name: "px", range: "pixels", text: { en: "Device pixel coordinates: `gl_FragCoord.xy`.", ko: "장치 픽셀 좌표. `gl_FragCoord.xy`." } }],
      returns: { range: "[0, 1)", text: { en: "A threshold that differs between neighbouring pixels.", ko: "이웃 픽셀끼리 다른 임곗값." } },
      ops: { en: "One dot and two fract", ko: "dot 1회, fract 2회" },
      example: {
        kind: "generator",
        glsl: glsl`float t = noise_ign(gl_FragCoord.xy);
return vec4(vec3(step(t, c.uv.x)), 1.0);`,
      },
      mistakes: [
        { en: "Passing uv or CSS px: the pattern then scales with the canvas and stops being per pixel.", ko: "uv나 CSS px를 넘기면 패턴이 캔버스와 함께 커져 픽셀 단위가 아니게 된다." },
        { en: "Using it as a texture: it is a regular pattern meant to be quantized away, not a look.", ko: "질감으로 쓴다. 양자화로 사라지라고 만든 규칙 패턴이지 보이는 무늬가 아니다." },
      ],
      credit: "Jorge Jimenez, \"Next Generation Post Processing in Call of Duty: Advanced Warfare\", SIGGRAPH 2014 (the published constants).",
    },
  },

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
    doc: {
      summary: {
        en: "2D value noise with a quintic blend: the cheapest smooth noise, and what `noise_fbm` sums.",
        ko: "5차 보간 2D value noise. 가장 싼 부드러운 노이즈이고, `noise_fbm`이 더하는 노이즈다.",
      },
      signatures: ["float noise_value2(vec2 p)"],
      params: [{ name: "p", range: "any", text: { en: "Noise space: one unit is one lattice cell. `c.px / 80.0` gives 80 px features.", ko: "노이즈 공간. 1이 격자 한 칸이다. `c.px / 80.0`이면 80px 크기의 무늬가 된다." } }],
      returns: { range: "0–1", text: { en: "Smooth noise, mean 0.5.", ko: "부드러운 노이즈. 평균 0.5." } },
      ops: { en: "4 hashes and a quintic blend", ko: "해시 4회와 5차 보간" },
      example: {
        kind: "generator",
        glsl: glsl`float n = noise_value2(coord_aspect(c.uv, c.aspect) * 6.0 + vec2(c.time * 0.2, c.seed));
return vec4(vec3(n), 1.0);`,
      },
      mistakes: [
        { en: "Expecting −1…1: value noise is 0–1. Center it with `n * 2.0 - 1.0` before using it as an offset.", ko: "−1…1이라고 생각한다. value noise는 0–1이다. 오프셋으로 쓰려면 `n * 2.0 - 1.0`으로 가운데를 맞춘다." },
        { en: "Feeding `c.uv` without a scale: the whole canvas is less than one cell and looks flat.", ko: "`c.uv`를 배율 없이 넣으면 캔버스 전체가 한 칸보다 작아 밋밋해 보인다." },
      ],
      credit: "Value noise (random values on an integer lattice, interpolated) with the quintic fade of Ken Perlin, \"Improving Noise\", SIGGRAPH 2002; the construction is the textbook one, as in The Book of Shaders, ch. 11.",
    },
  },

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
    doc: {
      summary: {
        en: "2D simplex noise: smoother and less grid-aligned than value noise, for flowing shapes and ribbons.",
        ko: "2D simplex 노이즈. value noise보다 매끄럽고 격자 방향이 덜 보여, 흐르는 형태와 리본에 쓴다.",
      },
      signatures: ["float noise_simplex2(vec2 p)"],
      params: [{ name: "p", range: "any", text: { en: "Noise space; features are about one unit across.", ko: "노이즈 공간. 무늬 하나가 약 1 크기다." } }],
      returns: { range: "−1…1", text: { en: "Signed noise, mean 0.", ko: "부호 있는 노이즈. 평균 0." } },
      ops: { en: "3 hashes, 3 corner falloffs", ko: "해시 3회, 꼭짓점 감쇠 3회" },
      example: {
        kind: "generator",
        glsl: glsl`float n = noise_simplex2(coord_aspect(c.uv, c.aspect) * 4.0 + vec2(0.0, c.time * 0.3));
return vec4(vec3(n * 0.5 + 0.5), 1.0);`,
      },
      mistakes: [
        { en: "Using it as 0–1: half the values are negative. Remap with `n * 0.5 + 0.5` for a color.", ko: "0–1로 쓴다. 값의 절반이 음수다. 색으로 쓰려면 `n * 0.5 + 0.5`로 옮긴다." },
        { en: "Animating by adding time to both axes: the field slides diagonally. Offset one axis, or use `noise_perlin3` with time as z.", ko: "시간을 두 축에 다 더하면 무늬가 대각선으로 미끄러진다. 한 축만 옮기거나, 시간을 z로 넣는 `noise_perlin3`를 쓴다." },
      ],
      credit: "Simplex lattice after Ken Perlin (2001) as explained in Stefan Gustavson, \"Simplex noise demystified\" (2005); written for Pottery with PCG gradients, no permutation table.",
    },
  },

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
    doc: {
      summary: {
        en: "3D gradient (Perlin) noise. Use the third axis for time, so a 2D field evolves in place instead of sliding.",
        ko: "3D 그라디언트(Perlin) 노이즈. 세 번째 축을 시간으로 쓰면 2D 무늬가 미끄러지지 않고 제자리에서 변한다.",
      },
      signatures: ["float noise_perlin3(vec3 p)"],
      params: [{ name: "p", range: "any", text: { en: "Noise space; `vec3(xy * scale, time * speed)`.", ko: "노이즈 공간. `vec3(xy * 배율, time * 속도)`." } }],
      returns: { range: "about −1…1", text: { en: "Signed noise, mean 0; values beyond ±0.9 are rare.", ko: "부호 있는 노이즈, 평균 0. ±0.9를 넘는 값은 드물다." } },
      ops: { en: "8 hashes and a trilinear quintic blend", ko: "해시 8회와 3축 5차 보간" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect) * 5.0;
float n = noise_perlin3(vec3(p, c.time * 0.25 + c.seed));
return vec4(vec3(n * 0.5 + 0.5), 1.0);`,
      },
      mistakes: [
        { en: "Sampling at integer z every frame: the noise is 0 on every lattice point, so whole frames go flat. Offset z by a fraction.", ko: "z를 정수로만 샘플한다. 격자점에서는 값이 0이라 프레임 전체가 밋밋해진다. z에 소수를 더한다." },
        { en: "Reaching for it in 2D: `noise_simplex2` is cheaper when nothing evolves in place.", ko: "2D에 쓴다. 제자리 변화가 필요 없으면 `noise_simplex2`가 더 싸다." },
      ],
      credit: "Gradient noise after Ken Perlin, \"Improving Noise\" (SIGGRAPH 2002): quintic fade and the 12 cube-edge gradients; written for Pottery with PCG hashing.",
    },
  },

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
    doc: {
      summary: {
        en: "Fractal sum of value noise: each octave doubles the frequency, scales the amplitude by `gain` and rotates the domain, so no grid lines line up. Clouds, smoke, terrain.",
        ko: "value noise의 프랙탈 합. 옥타브마다 주파수를 두 배로, 진폭은 `gain`배로 하고 좌표를 돌려 격자선이 겹치지 않는다. 구름, 연기, 지형.",
      },
      signatures: ["float noise_fbm(vec2 p, int octaves)", "float noise_fbm(vec2 p, int octaves, float gain)"],
      params: [
        { name: "p", range: "any", text: { en: "Noise space of the first octave.", ko: "첫 옥타브의 노이즈 공간." } },
        { name: "octaves", range: "1–5", text: { en: "Octave count; the loop is bounded at 5. Budget: 5, or 3 on a coarse pointer.", ko: "옥타브 수. 루프 상한은 5다. 예산은 5, coarse 포인터에서는 3." } },
        { name: "gain", range: "0.3–0.7", text: { en: "Amplitude kept per octave; 0.5 by default. Higher is rougher.", ko: "옥타브마다 남기는 진폭. 기본 0.5. 클수록 거칠다." } },
      ],
      returns: { range: "0–1", text: { en: "Normalized by the amplitude sum, mean 0.5, mostly 0.2–0.8.", ko: "진폭 합으로 정규화. 평균 0.5, 대부분 0.2–0.8." } },
      ops: { en: "`octaves` value-noise calls", ko: "value noise `octaves`회" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 p = coord_aspect(c.uv, c.aspect) * 3.0;
float n = noise_fbm(p + vec2(c.time * 0.1, c.seed), 5);
return vec4(vec3(n), 1.0);`,
      },
      mistakes: [
        { en: "Asking for more than 5 octaves: the loop stops at 5, and details smaller than a pixel only add shimmer.", ko: "5옥타브보다 많이 요청한다. 루프는 5에서 멈추고, 픽셀보다 작은 디테일은 반짝임만 늘린다." },
        { en: "Expecting full 0–1 contrast: the sum clusters near 0.5. Stretch it with `smoothstep(0.3, 0.7, n)`.", ko: "0–1 전체 대비를 기대한다. 합은 0.5 근처에 모인다. `smoothstep(0.3, 0.7, n)`으로 늘린다." },
        { en: "Calling it more than three times per pixel at full resolution: that is a domain warp; use `noise_warp1`, or `noise_warp2` in a T2 field.", ko: "전체 해상도에서 픽셀마다 세 번 넘게 부른다. 그건 도메인 워프다. `noise_warp1`을 쓰거나 T2 필드에서 `noise_warp2`를 쓴다." },
      ],
      credit: "fBM with per-octave rotation and detuned lacunarity after Inigo Quilez, \"fBM\" (iquilezles.org/articles/fbm); the rotation is a 3-4-5 triangle.",
    },
  },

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
    doc: {
      summary: {
        en: "One level of domain warping, f(p + amount·q(p)): fbm pushed around by two more fbm fields. Marbled, liquid shapes; 3 fbm calls.",
        ko: "1단 도메인 워프 f(p + amount·q(p)). fbm 두 개가 만든 흐름으로 fbm을 밀어낸다. 마블, 액체 같은 형태. fbm 3회.",
      },
      signatures: ["float noise_warp1(vec2 p, float amount, int octaves)", "float noise_warp1(vec2 p, float amount, int octaves, out vec2 q)"],
      params: [
        { name: "p", range: "any", text: { en: "Noise space.", ko: "노이즈 공간." } },
        { name: "amount", range: "0–4", text: { en: "How far the field is pushed, in noise units; 1–2 reads as liquid.", ko: "밀어내는 거리(노이즈 단위). 1–2면 액체처럼 보인다." } },
        { name: "octaves", range: "1–5", text: { en: "Octaves of each fbm call (3 calls).", ko: "fbm 호출(3회) 각각의 옥타브." } },
        { name: "q", range: "−1…1", text: { en: "Out: the warp vector, free to reuse for color.", ko: "출력. 워프 벡터. 색에 그대로 다시 쓸 수 있다." } },
      ],
      returns: { range: "0–1", text: { en: "The warped fbm.", ko: "워프한 fbm." } },
      ops: { en: "3 fbm calls (15 value-noise calls at 5 octaves)", ko: "fbm 3회(5옥타브면 value noise 15회)" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 q;
float n = noise_warp1(coord_aspect(c.uv, c.aspect) * 2.5 + vec2(c.time * 0.05, c.seed), 1.5, 4, q);
return vec4(n, n * 0.6 + 0.2 * q.x, 0.5 + 0.3 * q.y, 1.0);`,
      },
      mistakes: [
        { en: "Nesting two `noise_warp1` calls to get more swirl: that is `noise_warp2`, and it is T2 only.", ko: "소용돌이를 늘리려고 `noise_warp1`을 두 번 겹친다. 그건 `noise_warp2`이고 T2 전용이다." },
        { en: "Computing extra fbm for color: reuse `q` instead, it costs nothing.", ko: "색을 위해 fbm을 더 계산한다. `q`를 다시 쓰면 비용이 없다." },
      ],
      credit: "Domain warping after Inigo Quilez, \"Domain Warping\" (iquilezles.org/articles/warp), including the offset (5.2, 1.3).",
    },
  },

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
    doc: {
      summary: {
        en: "Two levels of domain warping: the deep, folded look of ink in water. 5 fbm calls, so only in a T2 field rendered at 0.5×.",
        ko: "2단 도메인 워프. 물속 잉크처럼 깊게 접힌 형태. fbm 5회라서 0.5배로 그리는 T2 필드에서만 쓴다.",
      },
      signatures: ["float noise_warp2(vec2 p, float amount, int octaves)", "float noise_warp2(vec2 p, float amount, int octaves, out vec2 q, out vec2 r)"],
      params: [
        { name: "p", range: "any", text: { en: "Noise space.", ko: "노이즈 공간." } },
        { name: "amount", range: "0–4", text: { en: "Push distance at both levels.", ko: "두 단계 모두의 밀어내는 거리." } },
        { name: "octaves", range: "1–5", text: { en: "Octaves of each of the 5 fbm calls; 3–4 is plenty in a low-resolution field.", ko: "fbm 5회 각각의 옥타브. 저해상도 필드에서는 3–4면 충분하다." } },
        { name: "q, r", range: "−1…1", text: { en: "Out: the two warp vectors, for color.", ko: "출력. 두 워프 벡터. 색에 쓴다." } },
      ],
      returns: { range: "0–1", text: { en: "The twice-warped fbm.", ko: "두 번 워프한 fbm." } },
      ops: { en: "5 fbm calls (25 value-noise calls at 5 octaves)", ko: "fbm 5회(5옥타브면 value noise 25회)" },
      example: {
        kind: "generator",
        glsl: glsl`vec2 q, r;
float n = noise_warp2(coord_aspect(c.uv, c.aspect) * 2.0 + vec2(c.time * 0.04, c.seed), 2.0, 4, q, r);
return vec4(n, 0.5 + 0.4 * r.x, 0.5 + 0.4 * length(q) - 0.2, 1.0);`,
      },
      mistakes: [
        { en: "Using it in a T1 effect at full resolution: on SwiftShader it alone takes several times the T1 budget (see Cost). Declare the effect T2.", ko: "T1 효과에서 전체 해상도로 쓴다. SwiftShader에서 이것 하나만으로 T1 예산의 몇 배가 든다(비용 참고). 효과를 T2로 선언한다." },
        { en: "Adding grain or fine detail inside the field: it is upscaled and blurs. Put grain in a full-resolution pointwise layer above.", ko: "필드 안에 그레인이나 잔디테일을 넣는다. 필드는 확대되어 흐려진다. 그레인은 위에 있는 전체 해상도 pointwise 레이어에 둔다." },
      ],
      tier: { en: "T2 only: call it in the low-resolution field of an effect declared T2, never at full resolution.", ko: "T2 전용: T2로 선언한 효과의 저해상도 필드에서만 부르고, 전체 해상도에서는 부르지 않는다." },
      credit: "Two-level domain warping after Inigo Quilez, \"Domain Warping\" (iquilezles.org/articles/warp), including the offsets.",
    },
  },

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
    doc: {
      summary: {
        en: "Cellular (Worley) noise over the 3×3 neighbouring cells: distance to the nearest and second-nearest point and the nearest cell's id. Cells, caustics, cracked glass.",
        ko: "주변 3×3 칸을 보는 셀룰러(Worley) 노이즈. 가장 가까운 점과 두 번째로 가까운 점까지의 거리, 가장 가까운 칸의 id를 준다. 세포, 커스틱, 깨진 유리.",
      },
      signatures: ["vec3 noise_voronoi(vec2 p, float jitter, float phase)"],
      params: [
        { name: "p", range: "any", text: { en: "Noise space; one cell per unit.", ko: "노이즈 공간. 1마다 칸 하나." } },
        { name: "jitter", range: "0–1", text: { en: "0 is a square grid, 1 fully irregular.", ko: "0은 정사각 격자, 1은 완전히 불규칙." } },
        { name: "phase", range: "any", text: { en: "Animates the points around their cells; pass time.", ko: "점이 칸 안에서 움직인다. 시간을 넘긴다." } },
      ],
      returns: {
        range: "x 0–0.9, y ≥ x, z 0–1",
        text: { en: "x: distance to the nearest point (F1); y: to the second (F2, approximate at the edges of the 3×3 window); z: a random id of the nearest cell. `y - x` draws the cell borders.", ko: "x: 가장 가까운 점까지 거리(F1). y: 두 번째 점까지(F2, 3×3 창 가장자리에서는 근사). z: 가장 가까운 칸의 난수 id. `y - x`로 칸 경계를 그린다." },
      },
      ops: { en: "9 hashes and 9 sin pairs", ko: "해시 9회, sin 9쌍" },
      example: {
        kind: "generator",
        glsl: glsl`vec3 v = noise_voronoi(coord_aspect(c.uv, c.aspect) * 6.0, 1.0, c.time * 0.5);
float edge = smoothstep(0.0, 0.08, v.y - v.x);
return vec4(vec3(v.z * edge), 1.0);`,
      },
      mistakes: [
        { en: "Treating F2 as exact: with jitter 1 the true second point can lie outside the window; fine for borders, not for measuring.", ko: "F2를 정확하다고 본다. jitter가 1이면 진짜 두 번째 점이 창 밖에 있을 수 있다. 경계선에는 충분하지만 측정에는 맞지 않는다." },
        { en: "Drawing borders with `step` on `y - x`: they alias. Use `smoothstep` with a width, or `sdf_aastep`.", ko: "`y - x`에 `step`으로 경계를 그리면 계단이 진다. 폭을 준 `smoothstep`이나 `sdf_aastep`을 쓴다." },
      ],
      credit: "Cellular noise after Steven Worley, \"A Cellular Texture Basis Function\" (SIGGRAPH 1996).",
    },
  },
} satisfies { [K in ChunkId]?: ChunkSource<ChunkId> };
