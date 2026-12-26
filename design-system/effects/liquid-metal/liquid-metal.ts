import { defineEffect, layer } from "@/lib/effects";

/**
 * Liquid metal: chrome-like bands flowing over a shape. A stripe phase built from the shape's edge gradient (so the
 * bands bend around its outline), the canvas uv along an angle, a simplex-noise warp and time, read through a
 * repeating ramp of token colors; red and blue read the ramp a little ahead of and behind green, which fringes the
 * band edges like a reflective surface. A T2 field: it renders at half resolution; put `mask` on it with the same
 * shape for a full-resolution edge. Reading a Poisson edge gradient into a striped, channel-shifted phase follows the
 * idea of Paper Shaders' liquid-metal (Apache-2.0); this code was written for Pottery. Spec: effect.md.
 */
export const liquidMetal = defineEffect({
  name: "liquid-metal",
  kind: "generator",
  tier: "T2",
  description: { en: "Chrome bands flowing over a shape, bending around its outline", ko: "도형 위를 흐르며 윤곽을 따라 휘는 크롬 띠" },
  mood: ["premium", "futuristic", "bold", "metal"],
  timeInputs: ["speed"],
  props: {
    shape: { type: "shape", description: { en: "The shape the metal fills", ko: "금속이 채우는 shape 레이어" } },
    stops: {
      type: "ramp",
      default: [
        { color: "--color-fg", at: 0 },
        { color: "--color-fg", at: 0.5 },
        { color: "--color-fg-subtle", at: 0.72 },
        { color: "--color-fg-subtle", at: 0.86 },
        { color: "--color-fg", at: 1 },
      ],
      min: 2,
      description: { en: "One period of the bands; make the first and last the same color so they repeat seamlessly", ko: "띠 한 주기. 처음과 끝을 같은 색으로 두면 이음매 없이 반복된다" },
    },
    repetition: { type: "number", default: 3, range: [0.5, 12], step: 0.1, description: { en: "Band periods across the canvas's height", ko: "캔버스 높이에 들어가는 띠 주기 수" } },
    bend: { type: "number", default: 1.6, range: [0, 4], step: 0.05, description: { en: "How far the bands follow the outline inward", ko: "띠가 윤곽을 따라 안쪽으로 휘는 정도" } },
    distortion: { type: "number", default: 0.35, range: [0, 1.5], step: 0.05, bindable: ["scroll", "intro", "pointer"], description: { en: "How much noise ripples the bands", ko: "노이즈가 띠를 일렁이게 하는 정도" } },
    shift: { type: "number", default: 0.05, range: [0, 0.3], step: 0.01, description: { en: "Red/blue phase shift: color fringes at band edges", ko: "빨강·파랑 위상 차이. 띠 경계의 색 번짐" } },
    angle: { type: "number", default: 70, range: [-180, 180], step: 1 },
    speed: { type: "number", default: 0.25, range: [0, 2], step: 0.05, description: { en: "Band periods the flow moves per second; not bindable, since it multiplies the clock", ko: "띠가 초당 흐르는 주기 수. 시계에 곱해지므로 바인딩하지 않는다" } },
    bevel: { type: "number", default: 24, range: [2, 200], step: 1, description: { en: "CSS px of the edge gradient made from distance, for shapes without one", ko: "엣지 그라디언트가 없는 도형에서 거리로 만드는 경사 폭(CSS px)" } },
  },
  uses: ["sdf.aastep", "color.oklab", "color.ramp", "noise.simplex2", "coord.aspect"],
  glsl: /* glsl */ `
// One period of the ramp, read cyclically, in linear RGB.
vec3 band(float x) {
  return color_oklabToLinear(color_ramp(fract(x), p_stops, p_stops_count, false));
}

vec4 effect(Ctx c) {
  float d = p_shape(c);
  float inside = 1.0 - sdf_aastep(0.0, d);
  if (inside <= 0.0) return vec4(0.0);
  // The edge gradient: the shape's own (text-mask, svg-mask), else a rounded bevel from its distance.
  float e = p_shape_edge(c);
  if (e < 0.0) e = sqrt(clamp(-d / p_bevel, 0.0, 1.0));
  vec2 p = coord_aspect(c.uv, c.aspect);
  float a = radians(p_angle);
  // Use one clock for distortion and flow. Preserve the original noise rate at speed 0.25.
  float flow = c.time * p_speed;
  float n = noise_simplex2(p * 2.2 + vec2(c.seed * 0.37, flow * 0.48));
  float phase = dot(p, vec2(cos(a), sin(a))) * p_repetition - e * p_bend + n * p_distortion - flow;
  vec3 lin = vec3(band(phase + p_shift).r, band(phase).g, band(phase - p_shift).b);
  // Brighter toward the middle, darker at the rim, like a rounded surface catching light from above.
  lin *= mix(0.7, 1.1, e);
  return vec4(lin, 1.0) * inside;
}
`,
  still: { frame: 1800 },
  reveal: "alpha",
});

/** `<LiquidMetal shape="logo" mask="logo" />` above a `<SvgMask id="logo" visible={false} />`. */
export const LiquidMetal = layer(liquidMetal);
