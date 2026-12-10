import { defineEffect, layer } from "@/lib/effects";

/**
 * Starfield: up to three layers of stars at different depths. Each layer is a grid of hashed cells; some cells
 * hold a star at a random spot. In the near layer a pixel looks at the 2×2 cells around its nearest cell corner,
 * which holds every star whose halo or streak can reach it (the plan's 3×3 is not needed and cost 15–16×); the
 * far layers' stars are a pixel or so and stay inside their cells, so one lookup does. Nearer layers have larger cells, larger and brighter stars, and move faster: they drift
 * with time and shift with the canvas's scroll progress, so the depth reads as parallax. Each star twinkles on a
 * phase of its own. `warp` stretches every star into a streak behind its motion; bound to scroll velocity, the
 * field rushes while the page scrolls fast and settles when it stops. Spec: effect.md.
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

// One star at a hashed cell: the cell holds a star if its third random number is under the density, somewhere
// within [lo, 1 - lo] of the cell. d is this pixel's offset from the cell's corner in cells. Returns the light
// and the star's random id. The streak runs from the star back along its motion (the field is sampled at
// px + offset * dir, so on screen the stars move along -dir and the trail lies along +dir).
vec2 star(ivec2 cell, vec2 d, float size, float lo, float radius, float streak, vec2 dir, float gain, int layer, float t) {
  vec2 h = noise_hash22(cell + ivec2(layer * 7919, layer * 104729));
  float present = step(fract(h.x * 11.31 + h.y * 5.17), p_density);
  vec2 e = (d - lo - (1.0 - 2.0 * lo) * h) * size;
  float s = clamp(dot(e, dir), 0.0, streak);
  e -= dir * s;
  float r = radius * (0.6 + 0.8 * h.x);
  // A soft point: r^2/(d^2 + 0.3 r^2), 3.3 at the center, 0.77 at r, a faint halo beyond. No sqrt, and no
  // fwidth: a star is a pixel or two wide, so the profile itself is the antialiasing.
  float r2 = r * r;
  float glow = r2 / (dot(e, e) + 0.3 * r2);
  // Twinkle: each star on its own phase and rate.
  float tw = mix(1.0, 0.25 + 0.75 * hump(t * (0.15 + 0.35 * h.y) + h.x * 7.0), p_twinkle);
  return vec2(present * glow * gain * (0.45 + 0.55 * h.y) * tw, h.y);
}

// The near layer: large stars with streaks, so their light crosses cell borders. A pixel looks at the 2x2 cells
// around the cell corner nearest to it: a star sits at least 0.1 of a cell inside its cell, so a star in any
// other cell is at least 0.6 of a cell away, and a streak of at most 0.4 of a cell, running left and down, cannot
// bring it within reach. Returns the light and the light-weighted sum of the stars' ids.
vec2 nearStars(vec2 px, float size, float radius, float streak, vec2 dir, float t) {
  vec2 q = px / size;
  vec2 fq = floor(q);
  vec2 base = fq - step(q - fq, vec2(0.5));
  vec2 sum = vec2(0.0);
  for (int k = 0; k < 4; k++) {
    vec2 cell = base + vec2(float(k % 2), float(k / 2));
    vec2 a = star(ivec2(cell), q - cell, size, 0.1, radius, streak, dir, 1.0, 3, t);
    sum += vec2(a.x, a.x * a.y);
  }
  return sum;
}

// A far layer: stars of a pixel or so, kept within the middle 60 % of their cells with streaks of at most 0.2 of
// a cell, so their light never reaches past their own cell and one lookup is enough. Three 3x3 layers measured
// twice T1's budget on SwiftShader.
vec2 farStars(vec2 px, float size, float radius, float streak, vec2 dir, float gain, int layer, float t) {
  vec2 q = px / size;
  vec2 fq = floor(q);
  vec2 a = star(ivec2(fq), q - fq, size, 0.2, radius, streak, dir, gain, layer, t);
  return vec2(a.x, a.x * a.y);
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
  // Streaks grow with warp: up to 0.9 of a cell in the near layer, 0.2 in the far ones (longer for the nearer,
  // faster layers either way).
  float w = p_warp;

  // The near layer always; depth 2 adds the farthest, depth 3 the middle one. Each sums its light and its
  // light-weighted star ids, so the tint is the ids' mean, read once.
  vec2 acc = nearStars(c.px + seed + 3.5 * (drift + lift), 112.0, 1.3 * p_size, 0.4 * 112.0 * w, dir, t);
  if (p_depth >= 2) acc += farStars(c.px + seed + drift + lift, 38.0, 0.55 * p_size, 0.2 * 38.0 * w, dir, 0.55, 1, t);
  if (p_depth >= 3) acc += farStars(c.px + seed + 2.0 * (drift + lift), 64.0, 0.85 * p_size, 0.2 * 64.0 * w, dir, 0.8, 2, t);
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
