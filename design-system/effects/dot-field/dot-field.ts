import { defineEffect, layer } from "@/lib/effects";

/**
 * Dot field: a grid of dots, one per cell, that parts around a fine pointer and swells as a slow wave runs
 * through it. Each dot is pushed from its home along the line from the pointer by `u·exp(−u²)` (u the distance
 * over the falloff radius), so the push is smooth everywhere and largest a little way out from the pointer; the
 * dots under the pointer shrink and those on the falloff radius swell and shift along the color ramp, opening a
 * clearing with a raised rim. A dot moves at most 0.45 of a cell and grows to at most 0.48, so it reaches
 * 0.93 of a cell from its home: a pixel needs only its own cell and the three around the corner it is nearest
 * to (2×2, written out; nine cells in a loop cost 9× the baseline against a T1 cap of 8×). Spec: effect.md.
 */
export const dotField = defineEffect({
  name: "dot-field",
  kind: "generator",
  tier: "T1",
  edges: true,
  description: { en: "A grid of dots that parts around the pointer", ko: "포인터 주위로 비켜나는 점 격자" },
  mood: ["technical", "minimal", "playful", "precise"],
  timeInputs: ["speed"],
  props: {
    colors: { type: "colors", default: ["--color-line-strong", "--color-primary"], min: 1, max: 8 },
    spacing: { type: "number", default: 24, range: [8, 64], step: 1 },
    size: { type: "number", default: 0.12, range: [0.04, 0.4], step: 0.01, bindable: ["scroll", "intro"] },
    falloff: { type: "number", default: 0.3, range: [0.05, 1], step: 0.01 },
    push: { type: "number", default: 0.6, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
    wave: { type: "number", default: 0.35, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
    speed: { type: "number", default: 0.5, range: [0, 2], step: 0.01 },
  },
  uses: ["color.oklab"],
  glsl: /* glsl */ `
// A smooth-enough periodic wave, 0–1, without a sin: a parabola per period. Its trough is a cusp, which a dot's
// size cannot show; nine sines per pixel cost more than the dots themselves.
float hump(float x) {
  float f = fract(x);
  return 4.0 * f * (1.0 - f);
}

// The ramp through the colors in OKLab: e = 0 is the first color (a dot at rest), 1 the last.
vec3 tint(float e) {
  int n = max(p_colors_count, 1);
  float x = clamp(e, 0.0, 1.0) * float(n - 1);
  int i = int(floor(x));
  int j = min(i + 1, n - 1);
  return mix(p_colors[i].xyz, p_colors[j].xyz, x - float(i));
}

// One dot: its coverage at this pixel and the energy that picks its color. Uniform inputs (the pointer, the
// falloff radius) are passed in so the four calls share them.
vec2 dotAt(vec2 home, vec2 px, float s, float t, float R, bool here, vec2 P, float aa) {
  // The wave: two humps across the grid at different angles and speeds, 0–1.
  float x = dot(home, vec2(0.8, 0.6)) / (9.0 * s);
  float y = (home.y - home.x) / (13.0 * s);
  float w = 0.5 * (hump(x - 0.16 * t) + hump(0.65 * x + 0.37 * y + 0.1 * t));
  float core = 0.0;
  float ring = 0.0;
  vec2 q = home;
  if (here) {
    vec2 d = (home - P) / R;
    float u2 = dot(d, d);
    float g = exp(-u2);
    // |d|·exp(−|d|²) peaks at 0.4289: normalise so the largest push is push × 0.45 of a cell.
    q += d * g * (p_push * 0.45 * s / 0.4289);
    // The dots under the pointer shrink and the ones around it swell, so the grid opens a clearing with a
    // raised rim rather than bulging like a lens. The ring u²·e^(1−u²) is 1 at the falloff radius.
    float g2 = g * g;
    core = g2 * g2 * p_push;
    ring = u2 * g * 2.7183 * p_push;
  }
  float grow = 1.0 + 1.3 * ring - 0.8 * core + 1.2 * p_wave * w;
  float r = min(s * p_size * max(grow, 0.0), 0.48 * s);
  float a = 1.0 - smoothstep(-aa, aa, length(px - q) - r);
  return vec2(a, clamp(max(ring, core) + 0.5 * p_wave * w, 0.0, 1.0));
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed + c.seed * 7.0;
  float s = p_spacing;
  // Centre the grid on the canvas, so partial cells are the same at opposite edges.
  vec2 px = c.px - 0.5 * mod(c.res, s);
  vec2 cell = floor(px / s);
  // The neighbours on the side of the corner this pixel is nearest to: −1 or +1 on each axis.
  vec2 o = step(0.5, px / s - cell) * 2.0 - 1.0;
  // Falloff radius in px, and whether there is a pointer: uniform for the whole canvas, so the branch is too.
  float R = p_falloff * min(c.res.x, c.res.y);
  bool here = c.pointer.x >= 0.0;
  vec2 P = c.pointer * c.res - 0.5 * mod(c.res, s);
  // Half a device pixel in CSS px, for the antialiased edge.
  float aa = 0.75 * max(fwidth(c.px.x), 1e-3);

  // The 2×2 cells written out (no loop): the dot that covers most wins, and its energy picks the color.
  vec2 h = (cell + 0.5) * s;
  vec2 d0 = dotAt(h, px, s, t, R, here, P, aa);
  vec2 d1 = dotAt(h + vec2(o.x, 0.0) * s, px, s, t, R, here, P, aa);
  vec2 d2 = dotAt(h + vec2(0.0, o.y) * s, px, s, t, R, here, P, aa);
  vec2 d3 = dotAt(h + o * s, px, s, t, R, here, P, aa);
  vec2 best = d0;
  if (d1.x > best.x) best = d1;
  if (d2.x > best.x) best = d2;
  if (d3.x > best.x) best = d3;
  vec3 rgb = color_oklabToLinear(tint(best.y));
  return vec4(rgb * best.x, best.x);
}
`,
  still: { frame: 1500 },
  firstFrameOffset: 2000,
  reveal: "alpha",
});

/** `<DotField spacing={24} />` inside `<EffectCanvas>`; the dots part around a fine pointer. */
export const DotField = layer(dotField);
