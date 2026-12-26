import { defineEffect, layer } from "@/lib/effects";

/**
 * Integer hash of a point index, the seed and a salt, as a number in [0, 1). Same input, same anchors. The inputs
 * are mixed with xxHash's 32-bit primes (Y. Collet, BSD-2-Clause: the constants only); the finalizer is the
 * xorshift-multiply pair C. Wellons found with hash-prospector ("Prospecting for Hash Functions", 2018; public
 * domain). It is not PCG: the shader side's `noise.hash` is.
 */
function rand(i: number, seed: number, salt: number): number {
  let h = Math.imul((i + 1) * 0x9e3779b1 + Math.round(seed) * 0x85ebca77 + salt * 0xc2b2ae3d, 0x27d4eb2f) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * Where the eight color points are at `time` (seconds, already scaled by speed), in the centered, aspect-correct
 * space of `coord_aspect` (the short side spans −0.5…0.5). Each point sits on a low-discrepancy spread over the
 * canvas and circles it on a slow Lissajous path of its own, so the field drifts without ever repeating soon.
 */
export function meshAnchors(seed: number, time: number, aspect: number): [number, number][] {
  const out: [number, number][] = [];
  const width = Math.max(1, aspect);
  for (let i = 0; i < 8; i++) {
    // Golden-ratio spread: the first `count` points cover the canvas evenly whatever the count.
    const bx = ((i * 0.618034 + rand(i, seed, 1) * 0.25) % 1) - 0.5;
    const by = ((i * 0.381966 + 0.29 + rand(i, seed, 2) * 0.25) % 1) - 0.5;
    const wx = 0.31 + 0.34 * rand(i, seed, 3);
    const wy = 0.27 + 0.36 * rand(i, seed, 4);
    const px = rand(i, seed, 5) * 6.2832;
    const py = rand(i, seed, 6) * 6.2832;
    const reach = 0.16 + 0.1 * rand(i, seed, 7);
    out.push([bx * width * 0.92 + reach * width * 0.6 * Math.sin(time * wx + px), by * 0.92 + reach * Math.cos(time * wy + py)]);
  }
  return out;
}

/**
 * Mesh gradient: up to eight token colors on points that drift across the canvas, blended by inverse distance
 * in OKLab so every midpoint stays vivid. Two sine warps, strongest in the middle, fold the field, and a swirl
 * that grows with the radius turns it. Spec: effect.md.
 *
 * Structure after Paper Shaders' mesh-gradient (Apache-2.0, paper.design): the 1/d^3.5 weights, two
 * center-weighted sine warps and a swirl proportional to the radius. The code is written for Pottery.
 */
export const meshGradient = defineEffect({
  name: "mesh-gradient",
  kind: "generator",
  tier: "T1",
  description: { en: "Soft color fields drifting into each other", ko: "부드러운 색면이 서로 흘러드는 그라디언트" },
  mood: ["calm", "premium", "soft", "airy"],
  timeInputs: ["speed"],
  props: {
    colors: { type: "colors", default: ["--color-decor-1-soft", "--color-surface", "--color-decor-1", "--color-decor-2"], min: 2, max: 8 },
    count: { type: "int", default: 4, range: [2, 8] },
    swirl: { type: "number", default: 0.1, range: [-1, 1], step: 0.01, bindable: ["pointer", "scroll"] },
    distortion: { type: "number", default: 0.8, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
    speed: { type: "number", default: 0.6, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "coord.rotate2", "color.oklab"],
  cpu: (props, frame) => ({
    anchors: meshAnchors(frame.seed, frame.time * Number(props.speed ?? 0.6), frame.res[0] / Math.max(1, frame.res[1])),
  }),
  extra: { anchors: { type: "vec2[]", size: 8 } },
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  float t = c.time * p_speed;
  vec2 p = coord_aspect(c.uv, c.aspect);

  // Two bends, strongest in the middle and gone at the far edges. The first pushes the field
  // sideways, the second pushes the result across it, so a color stretches into a long fold instead of being nudged.
  float bend = p_distortion * exp(-1.1 * dot(p, p));
  p += bend * 0.7 * vec2(0.96, 0.28) * sin(3.6 * p.y + 0.6 * p.x + t * 0.8 + 0.6);
  p += bend * 0.5 * vec2(-0.28, 0.96) * sin(2.4 * p.x + 0.8 * p.y - t * 0.6 + 2.2);

  // A swirl that grows with the radius: the middle holds, the rim turns.
  p = coord_rotate2(p, p_swirl * 2.4 * length(p));

  // Inverse-distance weights 1/d^3.5 (d² · d^1.5, two square roots instead of a pow), the points taking the
  // colors in turn, so six points over four colors repeat the first two.
  int n = max(p_colors_count, 1);
  vec3 lab = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= p_count) break;
    vec2 d = p - x_anchors[i];
    // The floor keeps each point a soft disc instead of a pinched spot.
    float d2 = dot(d, d) + 0.004;
    float w = 1.0 / (d2 * d2 * inversesqrt(sqrt(d2)));
    lab += w * p_colors[i % n].xyz;
    wsum += w;
  }
  lab /= wsum;

  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 4000,
  reveal: "alpha",
});

/** `<MeshGradient colors={[…]} />` inside `<EffectCanvas>`, usually first in the stack. */
export const MeshGradient = layer(meshGradient);
