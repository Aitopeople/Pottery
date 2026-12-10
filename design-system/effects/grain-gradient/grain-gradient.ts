import { defineEffect, layer } from "@/lib/effects";

/**
 * Grain gradient: a shape field (a wave, ripples, a blob or a lit sphere) whose edges a 3-octave fbm wobbles,
 * cut into flat bands of the token colors, with grain mixed into the field before the cut so every band edge
 * breaks up into a fine, printed-looking dither. Spec: effect.md.
 *
 * Structure after Paper Shaders' grain-gradient (Apache-2.0, paper.design): shape fields, a 3-octave fbm on the
 * edges, grain added before a stepped ramp. The shapes and the code are written for Pottery.
 */
export const grainGradient = defineEffect({
  name: "grain-gradient",
  kind: "generator",
  tier: "T1",
  description: { en: "Banded color shapes with grainy, printed edges", ko: "거친 인쇄 질감의 경계로 나뉜 색 띠 도형" },
  mood: ["editorial", "analog", "bold", "texture"],
  props: {
    shape: { type: "enum", options: ["wave", "ripple", "blob", "sphere"], default: "wave", compileTime: true },
    colors: { type: "colors", default: ["--color-surface", "--color-primary-subtle", "--color-info-line", "--color-primary"], min: 2, max: 8 },
    steps: { type: "int", default: 7, range: [2, 16] },
    softness: { type: "number", default: 0.3, range: [0, 1], step: 0.01 },
    grain: { type: "number", default: 0.5, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
    speed: { type: "number", default: 0.5, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "noise.fbm", "noise.hash", "color.oklab", "finish.applyReveal"],
  glsl: /* glsl */ `
// The field, 0 at the first color and 1 at the last, before banding.
float field(vec2 p, float t) {
  if (p_shape == 0) {
    // A hem that rolls across the canvas: the first color on top, the last at the bottom.
    float y = p.y + 0.13 * sin(p.x * 2.1 + t * 0.7) + 0.06 * sin(p.x * 4.3 - t * 1.1 + 1.7);
    return 0.56 - y * 1.05;
  }
  if (p_shape == 1) {
    // Rings spreading out from below the middle, the last color where they start.
    float r = length(p - vec2(0.0, -0.42));
    return 0.5 + 0.5 * cos(r * 11.0 - t * 1.4);
  }
  if (p_shape == 2) {
    // A soft blob whose outline breathes with two angular waves; the last color at its heart.
    float a = atan(p.y, p.x);
    float rad = 0.34 + 0.05 * sin(a * 3.0 + t * 0.9) + 0.035 * sin(a * 5.0 - t * 1.3 + 2.0);
    return clamp(1.2 - length(p) / (rad * 1.45), 0.0, 1.0);
  }
  // A sphere lit by a light that circles it: darker bands round the terminator, the first color outside.
  float r = length(p) / 0.36;
  vec3 light = normalize(vec3(0.65 * cos(t * 0.5), 0.55 + 0.2 * sin(t * 0.37), 0.75));
  vec3 n = vec3(p / 0.36, sqrt(max(1.0 - r * r, 0.0)));
  float lit = 0.18 + 0.82 * max(dot(n, light), 0.0);
  float inside = 1.0 - smoothstep(1.0 - fwidth(r), 1.0, r);
  return mix(0.08 * (1.0 - smoothstep(1.0, 1.9, r)), lit, inside);
}

// The ramp through the colors, mixed in OKLab.
vec3 rampAt(float u) {
  int n = max(p_colors_count, 1);
  float x = clamp(u, 0.0, 1.0) * float(n - 1);
  int i = int(floor(x));
  int j = min(i + 1, n - 1);
  return mix(p_colors[i].xyz, p_colors[j].xyz, x - float(i));
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed;
  vec2 p = coord_aspect(c.uv, c.aspect);

  // A slow fbm pushes the shape's edges around so no band is a clean curve.
  float wobble = noise_fbm(p * 2.4 + vec2(t * 0.06 + c.seed * 1.7, -t * 0.04), 3) - 0.5;
  float f = field(p + wobble * 0.12, t) + wobble * 0.22;

  // Grain is per device pixel and fixed in place, mixed in before the cut so band edges dither.
  ivec2 px = ivec2(gl_FragCoord.xy) + ivec2(int(abs(c.seed)) * 7919, 0);
  float g = noise_hash21(px) - 0.5;

  float steps = float(p_steps);
  float s = clamp(f, 0.0, 1.0) * steps - 0.5;
  float edge = clamp(0.5 * fwidth(s) + 0.5 * p_softness, 0.002, 0.5);
  s += g * p_grain * 0.9;
  float k = floor(s);
  float u = (k + smoothstep(0.5 - edge, 0.5 + edge, s - k)) / max(steps - 1.0, 1.0);

  vec3 rgb = color_oklabToLinear(rampAt(u));
  return finish_applyReveal(vec4(rgb, 1.0), c.reveal, FINISH_REVEAL_ALPHA, c.uv, c.aspect);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 2500,
  reveal: "alpha",
});

/** `<GrainGradient shape="wave" colors={[…]} />` inside `<EffectCanvas>`. */
export const GrainGradient = layer(grainGradient);
