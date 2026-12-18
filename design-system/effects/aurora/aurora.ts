import { defineEffect, layer } from "@/lib/effects";

/**
 * Aurora: three curtains of light hang from swooping hems, each moving in a different phase, with
 * fine rays bent along the sweep. Tinted along a ramp of the token colors that climbs toward the last
 * color at the top. In a dark theme they glow, combined like screen; in a light theme they are translucent ink
 * veils over the page instead. Spec: effect.md.
 */
export const aurora = defineEffect({
  name: "aurora",
  kind: "generator",
  tier: "T1",
  description: { en: "Curtains of light that sway across the top of a section", ko: "구획 위쪽을 흔들리며 가로지르는 빛의 커튼" },
  mood: ["dreamy", "night", "calm", "atmospheric"],
  timeInputs: ["speed"],
  props: {
    colors: { type: "colors", default: ["--color-graphic-3", "--color-info", "--color-graphic-1"], min: 2, max: 8 },
    amplitude: { type: "number", default: 0.5, range: [0, 1], step: 0.01, bindable: ["pointer", "scroll", "intro"] },
    softness: { type: "number", default: 0.35, range: [0, 1], step: 0.01 },
    height: { type: "number", default: 0.6, range: [0.1, 1], step: 0.01, bindable: ["scroll", "intro"] },
    reach: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    rays: { type: "number", default: 0.5, range: [0, 1], step: 0.01, description: { en: "Variation in the height of the rays", ko: "세로 광선의 높이 변화" } },
    speed: { type: "number", default: 0.5, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "noise.simplex2", "color.oklab", "finish.tonemap"],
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
  float t = c.time * p_speed + c.seed * 13.0;
  vec2 p = coord_aspect(c.uv, c.aspect);

  // Reference vertical distances to the section height even in portrait mode.
  float x = (c.uv.x - 0.5) * clamp(c.aspect, 1.4, 2.2);
  float y = c.uv.y;
  float soft = mix(0.008, 0.12, p_softness * p_softness);
  if (y < 0.36 - 0.33 * p_amplitude - 2.5 * soft) return vec4(0.0);
  float lift = 0.0;
  if (c.pointer.x >= 0.0) {
    float dx = (p.x - coord_aspect(c.pointer, c.aspect).x) / 0.25;
    lift = p_reach * 0.14 * exp(-dx * dx);
  }
  // Low-frequency folds steer the finer vertical texture. Ray variation changes
  // how far light reaches above a fold, leaving the luminous edge continuous.
  float warp = noise_simplex2(vec2(x * 1.37 + t * 0.09, 0.10 * t));
  float sweep = sin(x * 3.3 - t * 0.37 + warp * 0.55);
  float rays = noise_simplex2(vec2(x * 27.0 + warp * 1.4 + t * 0.42, y * 1.3 - t * 0.16));
  float uSum = 0.0;
  float aSum = 0.0;
  float clear = 1.0;
  for (int k = 0; k < 3; k++) {
    float f = float(k);
    float phase = 2.4 * f + x * (3.1 + f) + (0.39 - 0.33 * f) * t;
    float fold = sin(phase + 0.71 * warp);
    float pleat = sin(phase * 2.16 + warp * (1.25 + f));
    float hem = 0.36 + f * 0.105 + lift + p_amplitude * (0.14 * sweep + 0.145 * fold + 0.043 * pleat);
    float h = p_height * (0.77 + 0.12 * fold - 0.055 * f) * (1.0 + p_rays * (0.26 * rays + 0.16 * pleat));
    float above = max(0.0, y - hem) / h;
    float foot = max(0.0, hem - y) / (soft * (1.0 + f * 0.7));
    float veil = exp(-4.8 * above * above - 1.65 * foot * foot);
    float core = exp(-42.0 * above * above - 3.0 * foot * foot);
    float a = (0.61 * veil + 0.39 * core) * (0.77 + 0.16 * fold - 0.09 * f);
    uSum += a * (0.08 + 0.24 * f + 0.17 * sweep + above);
    aSum += a;
    clear *= 1.0 - a;
  }
  float coverage = 1.0 - clear;
  vec3 lab = rampAt(uSum / max(aSum, 1e-4));
  if (c.dark > 0.5) {
    vec3 light = finish_tanh(color_oklabToLinear(lab) * (1.15 * coverage + 0.62 * aSum));
    return vec4(light, coverage);
  }
  float ink = coverage * 0.74;
  return vec4(color_oklabToLinear(vec3(mix(lab.x, 0.81, 0.42), lab.yz)) * ink, ink);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 3000,
  reveal: "alpha",
  themes: { light: "ink" },
});

/** `<Aurora colors={[…]} />` inside `<EffectCanvas>` over a section; it draws nothing below its hems. */
export const Aurora = layer(aurora);
