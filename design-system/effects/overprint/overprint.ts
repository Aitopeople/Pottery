import { defineEffect, layer } from "@/lib/effects";

/**
 * Overprint: one picture printed in two passes, the way a risograph does it. A sun on the first plate, two
 * ridges on the second, each through its own halftone screen. Where the inks meet they multiply into a third
 * color nobody printed. The paper is whatever lies under the canvas. Spec: effect.md.
 */
export const overprint = defineEffect({
  name: "overprint",
  kind: "generator",
  tier: "T1",
  edges: true,
  themes: { light: "own" },
  description: { en: "A sun and two ridges printed from two ink plates, with a third color where they overlap", ko: "해와 두 능선을 잉크 두 판으로 찍고, 겹친 곳에 셋째 색이 나온다" },
  mood: ["print", "graphic", "editorial", "playful"],
  props: {
    colors: { type: "colors", default: ["--color-graphic-5", "--color-graphic-1"], min: 2, max: 2 },
    second: { type: "number", default: 1, range: [0, 1], bindable: ["scroll", "intro"] },
    slip: { type: "number", default: 5, range: [0, 40], bindable: ["scroll", "intro"] },
    size: { type: "number", default: 9, range: [4, 40], step: 0.5 },
  },
  uses: ["noise.fbm", "sdf.circle", "sdf.aastep", "finish.halftoneCell", "color.oklab"],
  glsl: /* glsl */ `
// The ink one plate leaves at this pixel: a hard-edged shape, screened by its tone.
float plate(Ctx c, float shape, float tone, float degrees) {
  if (shape <= 0.0) return 0.0;
  vec4 cell = finish_halftoneCell(c.px, p_size, radians(degrees));
  return shape * finish_halftoneDot(cell.xy, clamp(tone, 0.0, 1.0));
}

// The height of a ridge: one peak with its own slope on either side, roughened so it does not read as a triangle.
float ridge(float x, vec2 peak, vec2 slope, float seed) {
  return peak.y - (x < peak.x ? slope.x : slope.y) * abs(x - peak.x) + 0.05 * noise_fbm(vec2(x * 7.0, seed), 3);
}

vec4 effect(Ctx c) {
  float s = min(c.res.x, c.res.y);
  vec2 p = (c.px - 0.5 * c.res) / s;
  // The second plate never lands exactly where the first one did.
  vec2 q = p - vec2(p_slip, -0.6 * p_slip) / s;

  float sun = plate(c, sdf_fill(sdf_circle(p - vec2(0.02, 0.1), 0.34)), 1.02 - 0.9 * smoothstep(0.2, -0.3, p.y), 15.0);

  float far = ridge(q.x, vec2(0.14, 0.13), vec2(1.05, 0.85), 2.0);
  float near = ridge(q.x, vec2(-0.13, -0.12), vec2(1.5, 0.42), 9.0);
  float land = max(
    plate(c, sdf_fill((q.y - far) * 0.7), 0.95 - 1.5 * clamp(far - q.y, 0.0, 0.55), 45.0),
    plate(c, sdf_fill((q.y - near) * 0.8), 1.05 - 0.9 * clamp(near - q.y, 0.0, 0.6), 45.0));
  // The drum lays the second ink from the top down.
  land *= step(1.0 - c.uv.y, p_second);

  vec3 a = color_oklabToLinear(p_colors[0].xyz);
  vec3 b = color_oklabToLinear(p_colors[1].xyz);
  // Two inks darken light paper; on a dark page they are opaque inks that lighten each other.
  vec3 both = mix(a * b, a + b - a * b, c.dark);
  float overlap = sun * land;
  return vec4(a * (sun - overlap) + b * (land - overlap) + both * overlap, sun + land - overlap);
}
`,
  still: { frame: 0 },
  reveal: "alpha",
});

/** `<Overprint second={…} slip={5} />` inside `<EffectCanvas>`. */
export const Overprint = layer(overprint);
