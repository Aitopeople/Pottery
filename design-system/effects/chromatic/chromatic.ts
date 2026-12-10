import { defineEffect, layer } from "@/lib/effects";

/**
 * Chromatic aberration: red is read a little outward from the center, blue a little inward and green in
 * place, so edges grow colored fringes the way a cheap lens does. The offset grows toward the edges
 * (`falloff`) and is zero at `center`. Three reads of the layers below: a gather, so they render to a texture
 * first (one extra pass). A warp cannot do this: it moves all three channels together. Spec: effect.md.
 */
export const chromatic = defineEffect({
  name: "chromatic",
  kind: "gather",
  tier: "T1",
  description: { en: "Colored fringes that grow toward the edges, like a lens splitting red and blue", ko: "가장자리로 갈수록 커지는 색 번짐. 렌즈가 빨강과 파랑을 갈라놓듯" },
  mood: ["glitch", "cinematic", "retro", "motion"],
  props: {
    amount: { type: "number", default: 0.008, range: [0, 0.04], step: 0.001, bindable: ["scroll", "intro", "pointer", "scroll-velocity"] },
    falloff: { type: "number", default: 1.5, range: [0, 4], step: 0.1 },
    center: { type: "vec2", default: [0.5, 0.5], range: [0, 1] },
  },
  uses: ["coord.aspect"],
  glsl: /* glsl */ `
vec4 effect(Ctx c, sampler2D below) {
  // Aspect-correct direction from the center; r is 1 at the corners of a centered canvas.
  vec2 d = coord_aspect(c.uv, c.aspect) - coord_aspect(p_center, c.aspect);
  float r = length(d) / length(vec2(max(c.aspect, 1.0), max(1.0 / c.aspect, 1.0)) * 0.5);
  vec2 dir = length(d) > 1e-5 ? d / length(d) : vec2(0.0);
  // amount is in units of the short side; the difference of two inverse maps turns it back into a uv offset.
  vec2 off = coord_aspectInverse(dir * p_amount * pow(r, p_falloff), c.aspect) - coord_aspectInverse(vec2(0.0), c.aspect);
  vec4 red = texture(below, c.uv + off);
  vec4 green = texture(below, c.uv);
  vec4 blue = texture(below, c.uv - off);
  return vec4(red.r, green.g, blue.b, max(max(red.a, green.a), blue.a));
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Chromatic amount={0.008} />` inside `<EffectCanvas>`, above the layers it splits. */
export const Chromatic = layer(chromatic);
