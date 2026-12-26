import { defineEffect, layer } from "@/lib/effects";

/**
 * Chromatic aberration: red is read a little outward from the center, blue a little inward and green in
 * place, so edges grow colored fringes the way a cheap lens does. Choose a radial offset (`falloff`, zero at `center`)
 * or a constant one along `angle`. Three reads of the layers below: a gather, so they render to a texture
 * first (one extra pass). A warp cannot do this: it moves all three channels together. Spec: effect.md.
 */
export const chromatic = defineEffect({
  name: "chromatic",
  kind: "gather",
  tier: "T1",
  description: { en: "Split red and blue toward the edges of a lens or along a chosen direction", ko: "렌즈 가장자리로 갈수록 또는 지정한 한 방향으로 빨강과 파랑을 분리한다" },
  mood: ["glitch", "cinematic", "retro", "motion"],
  props: {
    amount: { type: "number", default: 0.008, range: [0, 0.04], step: 0.001, bindable: ["scroll", "intro", "pointer", "scroll-velocity"] },
    mode: { type: "enum", options: ["radial", "directional"], default: "radial", description: { en: "Lens fringes or a uniform directional split", ko: "렌즈 가장자리 또는 한 방향으로 색 분리" } },
    angle: { type: "number", showWhen: { prop: "mode", equals: "directional" }, default: 0, range: [-180, 180], step: 1, description: { en: "Direction in degrees in directional mode", ko: "한 방향 모드의 분리 각도(도)" } },
    falloff: { type: "number", showWhen: { prop: "mode", equals: "radial" }, default: 1.5, range: [0, 4], step: 0.1 },
    center: { type: "vec2", showWhen: { prop: "mode", equals: "radial" }, default: [0.5, 0.5], range: [0, 1] },
  },
  uses: ["coord.aspect"],
  glsl: /* glsl */ `
vec4 effect(Ctx c, sampler2D below) {
  // Aspect-correct direction from the center; r is 1 at the corners of a centered canvas.
  vec2 d = coord_aspect(c.uv, c.aspect) - coord_aspect(p_center, c.aspect);
  float len = length(d);
  float r = len / length(vec2(max(c.aspect, 1.0), max(1.0 / c.aspect, 1.0)) * 0.5);
  // amount * r^falloff along d / len. At the center d is zero and so is the offset; the max only keeps the
  // division finite. amount is in units of the short side; the difference of two inverse maps turns the
  // offset back into uv.
  vec2 shift = d * (p_amount * pow(max(r, 1e-5), p_falloff) / max(len, 1e-5));
  if (p_mode == 1) {
    float angle = radians(p_angle);
    shift = p_amount * vec2(cos(angle), sin(angle));
  }
  vec2 off = coord_aspectInverse(shift, c.aspect) - coord_aspectInverse(vec2(0.0), c.aspect);
  vec4 red = texture(below, c.uv + off);
  // The middle read is this pixel's own texel (the texture below is the canvas's size): fetched, not filtered.
  ivec2 size = textureSize(below, 0);
  ivec2 pixel = clamp(ivec2(c.uv * vec2(size)), ivec2(0), size - 1);
  vec4 green = texelFetch(below, pixel, 0);
  if (p_amount == 0.0) return green;
  vec4 blue = texture(below, c.uv - off);
  return vec4(red.r, green.g, blue.b, max(max(red.a, green.a), blue.a));
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Chromatic amount={0.008} />` inside `<EffectCanvas>`, above the layers it splits. */
export const Chromatic = layer(chromatic);
