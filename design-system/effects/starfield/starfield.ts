import { defineEffect, layer } from "@/lib/effects";

/**
 * Starfield: up to three layers of stars at different depths. Each layer is a grid of hashed cells; some cells
 * hold a star, anywhere in the cell. A pixel looks at the 2×2 cells around its nearest cell corner and keeps the
 * nearest star; a star's light ends within half a cell, so those four cells hold every star that can reach the
 * pixel and nothing is cut at a cell border (the plan's 3×3 on three layers measured 23–28× on SwiftShader, over
 * T1). Nearer layers have larger cells, larger and brighter stars, and move faster: they drift with time and
 * shift with the canvas's scroll progress, so the depth reads as parallax. Each star twinkles on a phase of its
 * own. `warp` stretches every star into a streak behind its motion; bound to scroll velocity, the field rushes
 * while the page scrolls fast and settles when it stops. Spec: effect.md.
 */
export const starfield = defineEffect({
  name: "starfield",
  kind: "generator",
  tier: "T1",
  description: { en: "Layers of stars drifting at different depths", ko: "깊이마다 다르게 흐르는 별의 층" },
  mood: ["night", "dreamy", "calm", "futuristic"],
  props: {
    colors: { type: "colors", default: ["--color-fg", "--color-info", "--color-warning"], min: 1, max: 8 },
    density: { type: "number", default: 0.45, range: [0.05, 1], step: 0.01, bindable: ["scroll", "intro"] },
    depth: { type: "int", default: 3, range: [1, 3] },
    size: { type: "number", default: 1, range: [0.5, 3], step: 0.05 },
    twinkle: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    parallax: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    warp: { type: "number", default: 0, range: [0, 1], step: 0.01, bindable: ["scroll-velocity", "scroll", "intro"] },
    speed: { type: "number", default: 0.3, range: [0, 2], step: 0.01 },
  },
  uses: ["noise.hash", "color.oklab", "finish.applyReveal"],
  glsl: /* glsl */ `
// A smooth-enough periodic wave, 0-1, without a sin: a parabola per period.
float hump(float x) {
  float f = fract(x);
  return 4.0 * f * (1.0 - f);
}

// One candidate star, in the cell at offset o from the block's first cell. Lengths are in cells: f is the
// pixel's offset from the first cell's corner, streak the streak's length. A cell holds a star when its third
// random number is under the density, anywhere in the cell. Keeps the star whose (distance / radius)^2 is
// smallest, with its two random numbers. The streak runs from the star back along its motion (the field is
// sampled at px + offset * dir, so on screen the stars move along -dir and the trail lies along +dir).
vec3 pick(vec3 best, ivec2 ci, vec2 f, ivec2 o, float streak, vec2 dir) {
  // One hash per cell, split into two numbers: all 24 bits and the low 12. The cell's two coordinates go in as
  // one integer; two cells share one only 7919 cells apart.
  ivec2 cc = ci + o;
  float n = noise_hash11(cc.x + 7919 * cc.y);
  vec2 h = vec2(n, fract(n * 4096.0));
  vec2 e = f - vec2(o) - h;
  e -= dir * clamp(dot(e, dir), 0.0, streak);
  // Radii differ per star: 1 / (0.7 to 1.6) of the layer's.
  float s = 0.7 + 0.9 * h.x;
  float k = dot(e, e) * s * s + 1e6 * step(p_density, fract(h.x * 11.31 + h.y * 5.17));
  return k < best.x ? vec3(k, h) : best;
}

// The nearest star of one layer: the 2x2 cells around the cell corner nearest to the pixel, taken half a streak
// back, so the block is centered on where a star that reaches the pixel can sit. Every star within half a cell
// of that point is in the block, and no star's light reaches farther (see lit), so nothing is cut at a cell
// border. Written out, not looped: a loop of four costs SwiftShader more than the four stars.
vec3 nearest(vec2 px, float cell, float streak, vec2 dir, int layer) {
  vec2 q = px / cell;
  vec2 first = floor(q - 0.5 * streak * dir - 0.5);
  vec2 f = q - first;
  ivec2 ci = ivec2(first) + ivec2(layer * 7919, layer * 104729);
  // No star yet: a distance no star has. (Set by component: a vec3 of literals reads as a color literal.)
  vec3 best = vec3(0.0);
  best.x = 1e6;
  best = pick(best, ci, f, ivec2(0, 0), streak, dir);
  best = pick(best, ci, f, ivec2(1, 0), streak, dir);
  best = pick(best, ci, f, ivec2(0, 1), streak, dir);
  best = pick(best, ci, f, ivec2(1, 1), streak, dir);
  return best;
}

// The light of a layer's nearest star and that light times the star's id. s.x is (distance / radius)^2 in
// cells; norm, (cell / the layer's radius)^2, turns it into k = (d / r)^2. A soft point: 1 / (k + 0.3), 3.3 at
// the center, 0.77 at r, a faint halo beyond, with no sqrt and no fwidth (a star is a pixel or two wide, so the
// profile itself is the antialiasing). A window brings the halo to zero at reach cells for the largest star,
// which is what lets nearest look at four cells only: half a cell less half the streak.
vec2 lit(vec3 s, float norm, float reach, float gain, float t) {
  float win = max(1.0 - s.x / (0.49 * reach * reach), 0.0);
  // Twinkle: each star on its own phase and rate.
  float tw = mix(1.0, 0.25 + 0.75 * hump(t * (0.15 + 0.35 * s.z) + s.y * 7.0), p_twinkle);
  float light = gain * (0.45 + 0.55 * s.z) * tw * win * win / (s.x * norm + 0.3);
  return vec2(light, light * s.z);
}

// The ramp through the colors in OKLab; ids are pushed toward the first color, so most stars take it.
vec3 tintAt(float id) {
  int n = max(p_colors_count, 1);
  float x = id * id * id * float(n - 1);
  int i = int(floor(x));
  int j = min(i + 1, n - 1);
  return mix(p_colors[i].xyz, p_colors[j].xyz, x - float(i));
}

vec4 effect(Ctx c) {
  float t = c.time;
  vec2 dir = normalize(vec2(-0.94, -0.34));
  vec2 seed = vec2(97.0, 61.0) * c.seed;
  // Each layer moves by its own factor: with time (drift), with the scroll progress (parallax).
  vec2 drift = dir * (t * p_speed * 14.0);
  vec2 lift = vec2(0.0, c.progress * p_parallax * 90.0);
  // Streaks grow with warp, up to 0.6 of a cell in every layer: 67 px near, 38 px in the middle, 23 px far,
  // close to the layers' speeds. The halo's reach gives way to the streak.
  float w = p_warp;
  float streak = 0.6 * w;
  float reach = 0.5 - 0.5 * streak;
  float inv = 1.0 / (p_size * p_size);

  // The near layer always; depth 2 adds the farthest, depth 3 the middle one. Each gives its nearest star's
  // light and that light times the star's id, so the tint is the ids' mean, read once.
  vec2 acc = lit(nearest(c.px + seed + 3.5 * (drift + lift), 112.0, streak, dir, 3), 7422.5 * inv, reach, 1.0, t);
  if (p_depth >= 2) acc += lit(nearest(c.px + seed + drift + lift, 38.0, streak, dir, 1), 4773.6 * inv, reach, 0.55, t);
  if (p_depth >= 3) acc += lit(nearest(c.px + seed + 2.0 * (drift + lift), 64.0, streak, dir, 2), 5669.2 * inv, reach, 0.8, t);
  // A streak spreads a star's light over its length, so the field dims as the warp grows.
  float light = acc.x / (1.0 + 3.0 * w);
  float id = acc.y / max(acc.x, 1e-4);
  vec3 lab = tintAt(id);

  vec4 col;
  if (c.dark > 0.5) {
    // Light on dark: the tint scaled by the light, alpha under it so it adds to the page.
    vec3 rgb = min(color_oklabToLinear(lab) * light, vec3(1.0));
    col = vec4(rgb, max(rgb.r, max(rgb.g, rgb.b)));
  } else {
    // Ink on paper: specks of a deeper tint, with the light as coverage.
    float ia = min(light, 1.0) * 0.85;
    col = vec4(color_oklabToLinear(vec3(lab.x * 0.8, lab.yz)) * ia, ia);
  }
  return finish_applyReveal(col, c.reveal, FINISH_REVEAL_ALPHA, c.uv, c.aspect);
}
`,
  still: { frame: 1500 },
  firstFrameOffset: 2000,
  reveal: "alpha",
  themes: { light: "ink" },
});

/** `<Starfield />` inside `<EffectCanvas>` over a dark section; bind `warp` to scroll velocity for a rush. */
export const Starfield = layer(starfield);
