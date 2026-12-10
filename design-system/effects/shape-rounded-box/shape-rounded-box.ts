import { anchorPreprocess, defineEffect, layer } from "@/lib/effects";

/**
 * A rectangle with rounded corners as a signed distance: card and window masks, frames. A shape layer returns the signed distance in CSS px (negative inside); the canvas turns it into a
 * one-device-pixel antialiased edge. Drawn on its own it is white coverage: use it as another layer's `mask`, as a
 * material's `shape`, or combine it with another shape through `with` (smooth union, subtraction, intersection).
 * Spec: effect.md.
 */
export const shapeRoundedBox = defineEffect({
  name: "shape-rounded-box",
  kind: "shape",
  tier: "T1",
  description: { en: "A rectangle with rounded corners as a signed distance: card and window masks, frames", ko: "부호 거리로 그린 모서리가 둥근 사각형. 카드·창 마스크, 프레임" },
  mood: ["geometric", "mask"],
  props: {
    center: { type: "vec2", default: [0.5, 0.5], bindable: ["pointer", "scroll", "intro"] },
    size: { type: "vec2", default: [0.6, 0.5], bindable: ["scroll", "intro"], description: { en: "Width and height; in uv and anchor units, fractions of the frame's width and height", ko: "너비와 높이. uv·anchor 단위에서는 프레임 너비·높이에 대한 비율" } },
    radius: { type: "number", default: 0.06, range: [0, 2048], step: 0.01, bindable: ["scroll", "intro"], description: { en: "Corner radius, at most half the shorter side", ko: "모서리 반지름. 짧은 변의 절반까지" } },
    units: {
      type: "enum",
      options: ["uv", "px", "anchor"],
      default: "uv",
      description: {
        en: "uv: positions 0–1 over the canvas (y up), sizes as fractions of its shorter side. px: CSS px from the canvas's bottom-left. anchor: the same as uv over the box of the element marked data-effect-anchor=\"<id>\"",
        ko: "uv: 캔버스 위 0–1 위치(y 위쪽), 크기는 짧은 변에 대한 비율. px: 캔버스 왼쪽 아래 기준 CSS px. anchor: data-effect-anchor=\"<id>\"가 붙은 요소의 상자 위에서 uv와 같다",
      },
    },
    with: { type: "shape", description: { en: "Another shape layer's id to combine with", ko: "합칠 다른 shape 레이어의 id" } },
    combine: { type: "enum", options: ["union", "subtract", "intersect"], default: "union" },
    smooth: { type: "number", default: 0, range: [0, 400], step: 1, bindable: ["scroll", "intro"], description: { en: "Blend width of the combination in CSS px (smin); 0 is a hard edge", ko: "합치는 경계의 폭(CSS px, smin). 0이면 딱 떨어진다" } },
  },
  uses: ["sdf.roundedBox", "sdf.smin"],
  extra: { frame: { type: "vec4" } },
  preprocess: anchorPreprocess,
  glsl: /* glsl */ `
// Positions and sizes are read in a frame: the canvas (uv), canvas px, or the anchored element's box.
vec4 frame(Ctx c) {
  return p_units == 2 && x_frame.z > 0.0 ? x_frame : vec4(0.0, 0.0, c.res);
}
vec2 place(Ctx c, vec2 v) {
  vec4 f = frame(c);
  return p_units == 1 ? v : f.xy + v * f.zw;
}
vec2 extent(Ctx c, vec2 v) {
  vec4 f = frame(c);
  return p_units == 1 ? v : v * f.zw;
}
float measure(Ctx c, float v) {
  vec4 f = frame(c);
  return p_units == 1 ? v : v * min(f.z, f.w);
}
// With another shape: union, subtraction or intersection, smoothed over p_smooth px.
float combine(Ctx c, float d) {
  float o = p_with(c);
  if (o > 1e4) return d;
  float k = max(p_smooth, 1e-3);
  if (p_combine == 0) return sdf_smin(d, o, k);
  if (p_combine == 1) return -sdf_smin(-d, o, k);
  return -sdf_smin(-d, -o, k);
}

float effect(Ctx c) {
  vec2 hs = 0.5 * extent(c, p_size);
  float r = min(measure(c, p_radius), min(hs.x, hs.y));
  return combine(c, sdf_roundedBox(c.px - place(c, p_center), hs, r));
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<ShapeRoundedBox id="…" visible={false} />` inside `<EffectCanvas>`, named by another layer's `mask` or `shape`. */
export const ShapeRoundedBox = layer(shapeRoundedBox);
