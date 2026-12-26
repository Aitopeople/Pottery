import { defineEffect, layer, placedShape, placedShapeProps } from "@/lib/effects";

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
    ...placedShapeProps,
  },
  uses: ["sdf.roundedBox", "sdf.smin"],
  ...placedShape(/* glsl */ `
float effect(Ctx c) {
  vec2 hs = 0.5 * extent(c, p_size);
  float r = min(measure(c, p_radius), min(hs.x, hs.y));
  return combine(c, sdf_roundedBox(c.px - place(c, p_center), hs, r));
}
`),
});

/** `<ShapeRoundedBox id="…" visible={false} />` inside `<EffectCanvas>`, named by another layer's `mask` or `shape`. */
export const ShapeRoundedBox = layer(shapeRoundedBox);
