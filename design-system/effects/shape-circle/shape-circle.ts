import { defineEffect, layer, placedShape, placedShapeProps } from "@/lib/effects";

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
    ...placedShapeProps,
  },
  uses: ["sdf.circle", "sdf.smin"],
  ...placedShape(/* glsl */ `
float effect(Ctx c) {
  return combine(c, sdf_circle(c.px - place(c, p_center), measure(c, p_radius)));
}
`),
});

/** `<ShapeCircle id="…" visible={false} />` inside `<EffectCanvas>`, named by another layer's `mask` or `shape`. */
export const ShapeCircle = layer(shapeCircle);
