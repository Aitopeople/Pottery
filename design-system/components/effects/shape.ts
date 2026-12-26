import type { PropSpec } from "./types";
import { anchorPreprocess } from "./runtime/preprocess";

/**
 * What the shape effects that are placed by props share (circle, ring, capsule, rounded box): the units their positions
 * and sizes are read in, combining with another shape, and the GLSL for both. An effect adds its own props and an
 * `effect` that returns its distance:
 *
 *   defineEffect({ …, kind: "shape", props: { center: …, ...placedShapeProps }, uses: ["sdf.circle", "sdf.smin"], ...placedShape(`…`) })
 */
export const placedShapeProps = {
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
} as const satisfies Record<string, PropSpec>;

const PLACE_AND_COMBINE = /* glsl */ `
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
`;

/**
 * The rest of a placed shape's `defineEffect`. `effect` is its GLSL: `place` turns a position into CSS px, `extent` a
 * width and height, `measure` a length, and `combine` applies `with`, `combine` and `smooth` to the distance.
 */
export const placedShape = (effect: string) =>
  ({
    extra: { frame: { type: "vec4" } },
    preprocess: anchorPreprocess,
    glsl: PLACE_AND_COMBINE + effect,
    still: { frame: 0 },
    reveal: "none",
  }) as const;
