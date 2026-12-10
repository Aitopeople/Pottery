import { defineEffect, layer } from "@/lib/effects";

/**
 * Integer hash of a ball index, the seed and a salt, as a number in [0, 1). Same input, same paths. The inputs are
 * mixed with xxHash's 32-bit primes (Y. Collet, BSD-2-Clause: the constants only); the finalizer is the
 * xorshift-multiply pair C. Wellons found with hash-prospector ("Prospecting for Hash Functions", 2018; public
 * domain). The same helper as mesh-gradient's.
 */
function rand(i: number, seed: number, salt: number): number {
  let h = Math.imul((i + 1) * 0x9e3779b1 + Math.round(seed) * 0x85ebca77 + salt * 0xc2b2ae3d, 0x27d4eb2f) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * Where the eight balls are at `time` (seconds, already scaled by speed), in the centered, aspect-correct space
 * of `coord_aspect` (the short side spans −0.5…0.5), and each ball's size relative to the others (z, 0.75–1.25).
 * Each ball circles the middle on a slow Lissajous path of its own, so they keep meeting and parting.
 */
export function metaballPaths(seed: number, time: number, aspect: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const width = Math.max(1, aspect);
  for (let i = 0; i < 8; i++) {
    const wx = 0.23 + 0.3 * rand(i, seed, 1);
    const wy = 0.19 + 0.3 * rand(i, seed, 2);
    const px = rand(i, seed, 3) * 6.2832;
    const py = rand(i, seed, 4) * 6.2832;
    const rx = (0.2 + 0.22 * rand(i, seed, 5)) * width;
    const ry = 0.16 + 0.2 * rand(i, seed, 6);
    out.push([rx * Math.sin(time * wx + px), ry * Math.cos(time * wy + py), 0.75 + 0.5 * rand(i, seed, 7)]);
  }
  return out;
}

/**
 * Metaballs: up to eight soft blobs drifting on their own paths, melting into each other where they meet. Each
 * ball adds a kernel (1 − d²/r²)³ to a field; the shape is where the field passes a threshold, cut with `fwidth`
 * so the edge stays one pixel soft at any size. `gooeyness` raises the threshold and widens the kernels to match,
 * so a lone ball keeps its size while neighbours reach for each other from further away. The colors are a ramp
 * in OKLab; each ball takes a stop, and where balls meet the color runs between their stops, weighted by their
 * kernels. A fine pointer is one more ball. Spec: effect.md.
 */
export const metaballs = defineEffect({
  name: "metaballs",
  kind: "generator",
  tier: "T1",
  description: { en: "Soft blobs that drift and melt into each other", ko: "떠다니다 서로 녹아드는 말랑한 방울" },
  mood: ["playful", "fluid", "friendly", "soft"],
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-info", "--color-graphic-2"], min: 1, max: 8 },
    count: { type: "int", default: 6, range: [1, 8] },
    size: { type: "number", default: 0.1, range: [0.04, 0.3], step: 0.01, bindable: ["scroll", "intro"] },
    gooeyness: { type: "number", default: 0.5, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
    reach: { type: "number", default: 0.6, range: [0, 1], step: 0.01 },
    speed: { type: "number", default: 0.4, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "pattern.metaball", "sdf.aastep", "color.oklab", "finish.applyReveal"],
  cpu: (props, frame) => ({
    balls: metaballPaths(frame.seed, frame.time * Number(props.speed ?? 0.4), frame.res[0] / Math.max(1, frame.res[1])),
  }),
  extra: { balls: { type: "vec3[]", size: 8 } },
  glsl: /* glsl */ `
// The ramp through the colors in OKLab: u = 0 is the first color, 1 the last.
vec3 rampAt(float u) {
  int n = max(p_colors_count, 1);
  float x = clamp(u, 0.0, 1.0) * float(n - 1);
  int i = int(floor(x));
  int j = min(i + 1, n - 1);
  return mix(p_colors[i].xyz, p_colors[j].xyz, x - float(i));
}

vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // The threshold rises with gooeyness; the kernel radius follows so a lone ball's edge stays at size:
  // (1 - d^2/r^2)^3 = T at d = size, so r = size / sqrt(1 - cbrt(T)).
  float T = mix(0.15, 0.6, p_gooeyness);
  float r = p_size * inversesqrt(1.0 - pow(T, 1.0 / 3.0));

  // Ball i takes stop i mod n of the ramp. The balls' ramp positions are averaged by their kernels and the color
  // read once, and balls past count weigh nothing instead of ending the loop: indexing the color array per ball
  // and breaking out at count together measured twice the cost on SwiftShader.
  float n1 = float(max(p_colors_count, 1) - 1);
  float last = float(p_count) - 0.5;
  float field = 0.0;
  float uSum = 0.0;
  for (int i = 0; i < 8; i++) {
    float w = pattern_metaball(p, x_balls[i].xy, r * x_balls[i].z) * step(float(i), last);
    field += w;
    uSum += w * mod(float(i), n1 + 1.0);
  }
  // A fine pointer is one more ball, in the last color.
  if (c.pointer.x >= 0.0) {
    float w = pattern_metaball(p, coord_aspect(c.pointer, c.aspect), r * p_reach);
    field += w;
    uSum += w * n1;
  }
  vec3 lab = rampAt(n1 > 0.0 ? uSum / max(field, 1e-4) / n1 : 0.0);

  // The edge: a one-pixel antialiased step of the field at the threshold (fwidth of the field, so it is as sharp
  // where the field is flat between two balls as at a lone ball's rim).
  float inside = sdf_aastep(T, field);
  // A little lift toward the thick middles, so the blobs read as soft volumes rather than flat cut-outs.
  lab.x += 0.06 * smoothstep(T, T + 0.8, field);
  vec3 rgb = color_oklabToLinear(lab);
  return finish_applyReveal(vec4(rgb * inside, inside), c.reveal, FINISH_REVEAL_ALPHA, c.uv, c.aspect);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 5000,
  reveal: "alpha",
});

/** `<Metaballs count={6} />` inside `<EffectCanvas>`; a fine pointer joins in as one more ball. */
export const Metaballs = layer(metaballs);
