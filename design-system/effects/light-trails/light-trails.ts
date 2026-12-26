import { defineEffect, layer } from "@/lib/effects";

/** Points of light sweep along curved paths with soft, tapering tails. See effect.md. */
export const lightTrails = defineEffect({
  name: "light-trails",
  kind: "generator",
  tier: "T1",
  edges: true,
  description: { en: "Points of light sweep along curved paths with soft, tapering tails", ko: "곡선을 따라 흐르며 꼬리가 부드럽게 사라지는 빛줄기" },
  mood: ["light", "technical", "flow", "speed"],
  timeInputs: ["speed"],
  props: {
    colors: { type: "colors", default: ["--color-glow-1", "--color-info", "--color-glow-3"], min: 1, max: 6 },
    count: { type: "int", default: 14, range: [3, 24] },
    width: { type: "number", default: 1.2, range: [0.5, 4], step: 0.1 },
    bend: { type: "number", default: 0.65, range: [0, 1], step: 0.01, bindable: ["pointer", "scroll", "intro"] },
    tail: { type: "number", default: 0.3, range: [0.05, 0.65], step: 0.01 },
    speed: { type: "number", default: 0.45, range: [0, 2], step: 0.01 },
    progress: { type: "number", default: 0, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
  },
  uses: ["color.oklab", "noise.hash"],
  glsl: /* glsl */ `
// Invert a continuous fan of curves. The two nearest lanes bound the fragment's
// footprint, so cost stays constant whether the bundle contains three paths or 24.
vec4 effect(Ctx c) {
  float x = c.uv.x;
  float n = float(p_count);
  float arc = sin(4.75 * x - 2.38);
  float mid = 0.5 + p_bend * 0.275 * arc;
  float fan = 0.5 + 0.5 * cos(6.28 * x + 0.32);
  float span = 0.21 + 0.46 * fan * (1.0 - 0.58 * p_bend * arc * arc);
  float stride = max(span * c.res.y / n, 1.0);
  float lane = (c.px.y - mid * c.res.y) / stride + (n - 1.0) * 0.5;
  float aa = max(0.65 * fwidth(lane) * stride, 0.3);
  float tick = 0.40 * c.time * p_speed + p_progress;
  float bright = 0.0;
  float glint = 0.0;
  for (int i = 0; i < 2; i++) {
    float k = floor(lane) + float(i);
    if (k < 0.0 || k >= n) continue;
    float seed = noise_hash11(int(k) + int(abs(c.seed)) * 7919);
    float head = fract(seed + tick) * (1.12 + p_tail) - 0.06;
    float along = head - x;
    float pulse = (1.0 - smoothstep(0.0, p_tail, max(0.0, along))) * smoothstep(-0.024, 0.0, along);
    float d = abs(lane - k) * stride;
    float core = 1.0 - smoothstep(0.5 * p_width - aa, 0.5 * p_width + aa, d);
    float haze = exp(-d / max(p_width * 2.7, 1.0)) * (1.0 - smoothstep(0.38, 1.0, abs(lane - k)));
    bright += (0.22 + pulse * 0.78) * core + 0.48 * haze * pulse;
    glint += core * pulse * pulse * pulse;
  }
  float u = clamp(0.6 * x + 0.4 * (lane + 0.5) / n, 0.0, 1.0) * float(p_colors_count - 1);
  int a = int(floor(u));
  int b = min(a + 1, p_colors_count - 1);
  vec3 lab = mix(p_colors[a].xyz, p_colors[b].xyz, fract(u));
  float alpha = min(1.0, bright);
  if (c.dark > 0.5) lab.x = mix(lab.x, 1.0, 0.74 * min(1.0, glint));
  return vec4(color_oklabToLinear(lab) * alpha, alpha);
}
`,
  still: { frame: 1300 },
  reveal: "alpha",
  themes: { light: "ink" },
});

export const LightTrails = layer(lightTrails);
