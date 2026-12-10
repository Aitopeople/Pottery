import { defineEffect, layer } from "@/lib/effects";

/**
 * Line waves: up to twelve thin glowing lines across the canvas, each a sine wave with its own frequency and
 * phase under a shared slow swell, so the bundle twists and breathes. Each pixel takes its distance to every line
 * (the vertical gap divided by the slope's length, exact enough for gentle waves), turns it into an
 * antialiased core plus a 1/d halo that fades out at a set reach, and adds the light up in linear RGB; the
 * lines' places on the color ramp are averaged by light, so the color is read and converted once. The glow is
 * pattern_curveGlow's shape written inline, with one `fwidth` per pixel instead of one per line and a halo that
 * ends, so pixels beyond the band return early. A fine pointer gathers the lines toward it. In a dark theme the lines glow; in a light theme
 * they are drawn as ink. Spec: effect.md.
 */
export const lineWaves = defineEffect({
  name: "line-waves",
  kind: "generator",
  tier: "T1",
  description: { en: "Thin lines of light waving across a section", ko: "구획을 가로질러 일렁이는 가는 빛의 선" },
  mood: ["calm", "technical", "elegant", "night"],
  props: {
    colors: { type: "colors", default: ["--color-graphic-3", "--color-graphic-2", "--color-graphic-1"], min: 1, max: 8 },
    count: { type: "int", default: 7, range: [1, 12] },
    amplitude: { type: "number", default: 0.5, range: [0, 1], step: 0.01, bindable: ["pointer", "scroll", "intro"] },
    spread: { type: "number", default: 0.35, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
    glow: { type: "number", default: 0.6, range: [0, 2], step: 0.01, bindable: ["scroll", "intro"] },
    width: { type: "number", default: 1.2, range: [0.5, 4], step: 0.1 },
    pull: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    speed: { type: "number", default: 0.4, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "color.oklab", "finish.tonemap", "finish.applyReveal"],
  glsl: /* glsl */ `
// The ramp through the colors in OKLab: u = 0 is the first line's color, 1 the last's.
vec3 rampAt(float u) {
  int n = max(p_colors_count, 1);
  float x = clamp(u, 0.0, 1.0) * float(n - 1);
  int i = int(floor(x));
  int j = min(i + 1, n - 1);
  return mix(p_colors[i].xyz, p_colors[j].xyz, x - float(i));
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed + c.seed * 5.0;
  vec2 p = coord_aspect(c.uv, c.aspect);
  // CSS px per unit of p (the short side spans one unit), and half a device pixel in CSS px for the core's edge,
  // taken before any branch.
  float unit = min(c.res.x, c.res.y);
  float aa = 0.75 * max(fwidth(c.px.x), 1e-3);
  // How far the halo reaches, in CSS px. It falls to zero there, so pixels beyond it can stop early.
  float reach = 40.0 * p_width * (1.0 + p_glow);

  // The shared swell: a slow sine along x that every line's amplitude rides on, and its slope.
  float sw = 0.5 * p.x + 0.23 * t;
  float m = 0.7 + 0.3 * sin(sw);
  float dm = 0.15 * cos(sw);
  float A = 0.16 * p_amplitude;

  // A fine pointer gathers the lines toward its height near its x: a Gaussian bump g(x) and its slope.
  float g = 0.0;
  float dg = 0.0;
  float py = 0.0;
  if (c.pointer.x >= 0.0) {
    vec2 q = coord_aspect(c.pointer, c.aspect);
    float u = (p.x - q.x) / 0.22;
    g = p_pull * 0.8 * exp(-u * u);
    dg = -2.0 * u / 0.22 * g;
    py = q.y;
  }

  // Outside the band the lines can reach (their spread, the wave, the pull toward the pointer) plus the halo,
  // nothing is drawn: return before the loop, so the empty part of a section costs almost nothing.
  float band = max(0.5 * p_spread + A, g > 0.0 ? abs(py) : 0.0);
  if (abs(p.y) > band + reach / unit) return vec4(0.0);

  int n = p_count;
  float total = 0.0;
  float uSum = 0.0;
  for (int i = 0; i < 12; i++) {
    if (i >= n) break;
    float k = n > 1 ? float(i) / float(n - 1) : 0.5;
    float y0 = (k - 0.5) * p_spread;
    float f = 2.0 + 1.6 * k;
    float a = f * p.x + t * (0.9 + 0.35 * k) + k * 2.1;
    float s = sin(a);
    // y(x) and y'(x): the wave on the swell, pulled toward the pointer's height. The distance is the vertical gap
    // over the slope's length, exact enough for gentle waves.
    float y = y0 + A * s * m + g * (py - y0);
    float dy = A * (f * cos(a) * m + s * dm) + dg * (py - y0);
    float d = abs(p.y - y) * inversesqrt(1.0 + dy * dy) * unit;
    // An antialiased core and a 1/d halo (pattern_curveGlow's shape) that fades to zero at reach.
    float core = 1.0 - smoothstep(0.5 * p_width - aa, 0.5 * p_width + aa, d);
    float fade = max(1.0 - d / reach, 0.0);
    float light = core + p_glow * p_width / (d + p_width) * fade * fade;
    total += light;
    uSum += light * k;
  }
  vec3 lab = rampAt(uSum / max(total, 1e-4));

  vec4 col;
  if (c.dark > 0.5) {
    // Light on dark: added up in linear and tone mapped, alpha under the light so it adds to the page.
    vec3 rgb = finish_tanh(color_oklabToLinear(lab) * total * 1.4);
    col = vec4(rgb, max(rgb.r, max(rgb.g, rgb.b)) * 0.9);
  } else {
    // Ink on paper: a deeper version of the color. Coverage grows with the square of the light, so the core is
    // ink and the halo only a faint wash.
    float ia = 1.0 - exp(-2.0 * total * total);
    col = vec4(color_oklabToLinear(vec3(lab.x * 0.78, lab.yz * 1.15)) * ia, ia);
  }
  return finish_applyReveal(col, c.reveal, FINISH_REVEAL_ALPHA, c.uv, c.aspect);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 3000,
  reveal: "alpha",
  themes: { light: "ink" },
});

/** `<LineWaves count={7} />` inside `<EffectCanvas>` behind a section; the lines gather toward a fine pointer. */
export const LineWaves = layer(lineWaves);
