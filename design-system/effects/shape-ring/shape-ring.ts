import { defineEffect, layer, placedShape, placedShapeProps } from "@/lib/effects";

/**
 * A ring or an arc with round caps as a signed distance: progress rings, orbits, outlines. A shape layer returns the signed distance in CSS px (negative inside); the canvas turns it into a
 * one-device-pixel antialiased edge. Drawn on its own it is white coverage: use it as another layer's `mask`, as a
 * material's `shape`, or combine it with another shape through `with` (smooth union, subtraction, intersection).
 * Spec: effect.md.
 */
export const shapeRing = defineEffect({
  name: "shape-ring",
  kind: "shape",
  tier: "T1",
  description: { en: "A ring or an arc with round caps as a signed distance: progress rings, orbits, outlines", ko: "부호 거리로 그린 고리, 또는 끝이 둥근 호. 진행 고리, 궤도, 외곽선" },
  mood: ["geometric", "mask", "progress"],
  props: {
    center: { type: "vec2", default: [0.5, 0.5], bindable: ["pointer", "scroll", "intro"] },
    radius: { type: "number", default: 0.3, range: [0, 4096], step: 0.01, bindable: ["pointer", "scroll", "intro"] },
    thickness: { type: "number", default: 0.04, range: [0, 1024], step: 0.005, bindable: ["scroll", "intro"] },
    arc: { type: "number", default: 360, range: [0, 360], step: 1, bindable: ["scroll", "intro", "pointer"], description: { en: "Degrees of the ring drawn; 360 is the whole ring", ko: "그리는 고리의 각도. 360이면 고리 전체" } },
    angle: { type: "number", default: 90, range: [-360, 360], step: 1, bindable: ["scroll", "time"], description: { en: "Where the arc's middle points, in degrees (90: up)", ko: "호의 가운데가 향하는 각도(90: 위)" } },
    ...placedShapeProps,
  },
  uses: ["sdf.ring", "sdf.arc", "sdf.smin"],
  ...placedShape(/* glsl */ `
float effect(Ctx c) {
  vec2 p = c.px - place(c, p_center);
  float r = measure(c, p_radius);
  float w = measure(c, p_thickness);
  float d = p_arc >= 359.99 ? sdf_ring(p, r, w) : sdf_arc(p, r, w, radians(p_angle), radians(0.5 * p_arc));
  // An arc of 0 degrees draws nothing rather than a dot.
  if (p_arc <= 0.0) d = 1e5;
  return combine(c, d);
}
`),
});

/** `<ShapeRing id="…" visible={false} />` inside `<EffectCanvas>`, named by another layer's `mask` or `shape`. */
export const ShapeRing = layer(shapeRing);
