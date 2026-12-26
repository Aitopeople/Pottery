import { defineEffect, layer, placedShape, placedShapeProps } from "@/lib/effects";

/**
 * A thick segment with round ends as a signed distance: pills, strokes, a bar that grows. A shape layer returns the signed distance in CSS px (negative inside); the canvas turns it into a
 * one-device-pixel antialiased edge. Drawn on its own it is white coverage: use it as another layer's `mask`, as a
 * material's `shape`, or combine it with another shape through `with` (smooth union, subtraction, intersection).
 * Spec: effect.md.
 */
export const shapeCapsule = defineEffect({
  name: "shape-capsule",
  kind: "shape",
  tier: "T1",
  description: { en: "A thick segment with round ends as a signed distance: pills, strokes, a bar that grows", ko: "부호 거리로 그린 끝이 둥근 두꺼운 선분. 알약, 획, 자라는 막대" },
  mood: ["geometric", "mask"],
  props: {
    from: { type: "vec2", default: [0.3, 0.5], bindable: ["pointer", "scroll", "intro"] },
    to: { type: "vec2", default: [0.7, 0.5], bindable: ["pointer", "scroll", "intro"] },
    radius: { type: "number", default: 0.08, range: [0, 2048], step: 0.01, bindable: ["scroll", "intro"] },
    ...placedShapeProps,
  },
  uses: ["sdf.capsule", "sdf.smin"],
  ...placedShape(/* glsl */ `
float effect(Ctx c) {
  return combine(c, sdf_capsule(c.px, place(c, p_from), place(c, p_to), measure(c, p_radius)));
}
`),
});

/** `<ShapeCapsule id="…" visible={false} />` inside `<EffectCanvas>`, named by another layer's `mask` or `shape`. */
export const ShapeCapsule = layer(shapeCapsule);
