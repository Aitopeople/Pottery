import { anchorPreprocess, defineEffect, layer } from "@/lib/effects";

/**
 * A circle as a signed distance: a mask, a material's outline, or a disc. A shape layer returns the signed distance in CSS px (negative inside); the canvas turns it into a
 * one-device-pixel antialiased edge. Drawn on its own it is white coverage: use it as another layer's `mask`, as a
 * material's `shape`, or combine it with another shape through `with` (smooth union, subtraction, intersection).
 * Spec: effect.md.
 */
export const shapeCircle = defineEffect({
  name: "shape-circle",
  kind: "shape",
  tier: "T1",
  description: { en: "A circle as a signed distance: a mask, a material's outline, or a disc", ko: "부호 거리로 그린 원. 마스크, 재질의 윤곽선, 원판" },
  mood: ["geometric", "mask"],
  props: {
    center: { type: "vec2", default: [0.5, 0.5], bindable: ["pointer", "scroll", "intro"] },
    radius: { type: "number", default: 0.25, range: [0, 4096], step: 0.01, bindable: ["pointer", "scroll", "intro"] },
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
  uses: ["sdf.circle", "sdf.smin"],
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
  return combine(c, sdf_circle(c.px - place(c, p_center), measure(c, p_radius)));
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<ShapeCircle id="…" visible={false} />` inside `<EffectCanvas>`, named by another layer's `mask` or `shape`. */
export const ShapeCircle = layer(shapeCircle);
