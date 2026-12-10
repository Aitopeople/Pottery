import { defineEffect, layer } from "@/lib/effects";

/**
 * A mask over the layers below: inside the shape they show, outside the canvas is clear. `open` (0–1) says
 * how far the shape has opened and takes an `intro` or `scroll` binding, so a full-stage reveal is drawn in
 * the shader instead of animating `clip-path`. Four shapes: a circle from a point, a rounded box growing
 * from a card to the full canvas, a straight wipe, and a noise dissolve. Spec: effect.md.
 */
export const reveal = defineEffect({
  name: "reveal",
  kind: "pointwise",
  tier: "T1",
  description: {
    en: "A circle, rounded box, wipe or noise dissolve that opens over the layers below as a binding moves",
    ko: "바인딩을 따라 아래 레이어 위로 열리는 원, 둥근 상자, 와이프, 노이즈 디졸브 마스크",
  },
  mood: ["cinematic", "bold", "editorial"],
  props: {
    shape: {
      type: "enum",
      options: ["circle", "rounded-box", "wipe", "dissolve"],
      default: "rounded-box",
      compileTime: true,
      description: { en: "The mask's shape", ko: "마스크 모양" },
    },
    open: {
      type: "number",
      default: 1,
      range: [0, 1],
      step: 0.01,
      bindable: ["intro", "scroll"],
      description: { en: "0 closed (or the starting box), 1 the whole canvas", ko: "0은 닫힘(또는 시작 상자), 1은 캔버스 전체" },
    },
    center: {
      type: "vec2",
      default: [0.5, 0.5],
      range: [0, 1],
      description: { en: "Where the circle and the box start, in uv (y up)", ko: "원과 상자가 시작하는 곳. uv(y는 위쪽)" },
    },
    start: {
      type: "vec2",
      default: [0.6, 0.5],
      range: [0, 1],
      description: { en: "rounded-box: its width and height at open 0, as shares of the canvas", ko: "rounded-box: open 0일 때의 너비와 높이. 캔버스에 대한 비율" },
    },
    radius: {
      type: "number",
      default: 24,
      range: [0, 160],
      step: 1,
      description: { en: "rounded-box: the corner radius at open 0 in CSS px; it reaches 0 at open 1", ko: "rounded-box: open 0일 때의 모서리 반지름(CSS px). open 1에서 0이 된다" },
    },
    angle: {
      type: "number",
      default: 90,
      range: [0, 360],
      step: 1,
      description: { en: "wipe: the direction it travels, in degrees (90 = upward)", ko: "wipe: 나아가는 방향(도). 90은 위쪽" },
    },
    scale: {
      type: "number",
      default: 96,
      range: [16, 480],
      step: 1,
      description: { en: "dissolve: the size of the noise's features in CSS px", ko: "dissolve: 노이즈 무늬의 크기(CSS px)" },
    },
    softness: {
      type: "number",
      default: 1,
      range: [0, 64],
      step: 0.5,
      description: { en: "The edge's width in CSS px; 1 is a crisp antialiased edge", ko: "가장자리 폭(CSS px). 1이면 또렷한 안티에일리어싱 경계" },
    },
  },
  uses: ["sdf.circle", "sdf.roundedBox", "noise.value2"],
  glsl: /* glsl */ `
// Coverage of a signed distance in CSS px (negative inside): a smooth step over the edge's width, never
// narrower than one device pixel.
float coverage(float d, float soft) {
  float w = max(0.5 * soft, 0.5 * fwidth(d));
  return 1.0 - smoothstep(-w, w, d);
}

vec4 effect(Ctx c, vec4 below) {
  float o = clamp(p_open, 0.0, 1.0);
  vec2 res = c.res;
  float soft = max(p_softness, 0.0);
  float m;
  if (p_shape == 0) {
    // circle: grows from the center until it passes the farthest corner.
    vec2 ctr = p_center * res;
    float far = length(max(ctr, res - ctr));
    m = coverage(sdf_circle(c.px - ctr, o * (far + soft)), soft);
  } else if (p_shape == 1) {
    // rounded-box: from the starting card to the whole canvas, its center moving to the canvas's.
    vec2 half0 = 0.5 * p_start * res;
    vec2 half1 = 0.5 * res + soft;
    vec2 ctr = mix(p_center * res, 0.5 * res, o);
    float r = mix(p_radius, 0.0, o);
    m = coverage(sdf_roundedBox(c.px - ctr, mix(half0, half1, o), r), soft);
  } else if (p_shape == 2) {
    // wipe: a straight edge travelling across the canvas from the side opposite its direction.
    float a = radians(p_angle);
    vec2 dir = vec2(cos(a), sin(a));
    float lo = min(0.0, dir.x * res.x) + min(0.0, dir.y * res.y);
    float hi = max(0.0, dir.x * res.x) + max(0.0, dir.y * res.y);
    float edge = mix(lo - soft, hi + soft, o);
    m = coverage(dot(c.px, dir) - edge, soft);
  } else {
    // dissolve: two octaves of value noise; a pixel shows once open passes its value.
    vec2 q = c.px / max(p_scale, 1.0) + vec2(c.seed * 7.31, c.seed * 3.17);
    float n = 0.65 * noise_value2(q) + 0.35 * noise_value2(q * 2.03 + 17.0);
    float w = 0.02 + soft / max(p_scale, 1.0);
    float t = mix(-w, 1.0 + w, o);
    m = 1.0 - smoothstep(t - w, t + w, n);
  }
  return below * m;
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Reveal shape="circle" open={{ bind: "scroll", scene: "launch", to: [0, 1] }} />` above the layers it masks. */
export const Reveal = layer(reveal);
