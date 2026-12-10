import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { FlutedGlass } from "./fluted-glass";

// Glass changes what is below it, so the stories draw a field first: soft color blobs with a sharp ring, so both
// the blur of the flutes and the bending of an edge show.
export default {
  title: "Effects/Fluted glass",
  tags: ["immersive"],
};

const field = defineEffect({
  name: "fluted-glass-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the fluted-glass stories", ko: "fluted-glass 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary-subtle", "--color-primary", "--color-graphic-2"], min: 3, max: 3 } },
  uses: ["coord.aspect", "color.oklab", "sdf.ring", "sdf.aastep"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 a = vec2(-0.3 + 0.15 * sin(c.time * 0.5), 0.1 * cos(c.time * 0.4));
  vec2 b = vec2(0.3 + 0.12 * cos(c.time * 0.3), -0.08 + 0.1 * sin(c.time * 0.6));
  vec3 lab = mix(p_colors[0].xyz, p_colors[1].xyz, exp(-6.0 * dot(p - a, p - a)));
  lab = mix(lab, p_colors[2].xyz, exp(-8.0 * dot(p - b, p - b)));
  // A ring with a crisp edge in the middle, in px.
  float ring = 1.0 - sdf_aastep(0.0, sdf_ring(c.px - 0.5 * c.res, 0.28 * min(c.res.x, c.res.y), 6.0));
  lab = mix(lab, p_colors[1].xyz, ring);
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
});
const Field = layer(field);

const heading = sample({ en: "Light through reeded glass", ko: "골 유리를 지나는 빛" });

/** The field and the glass fill a panel; the heading sits on a card in front, as on a hero. */
const Stage = (props: { children: ReactNode }) => (
  <section className="relative isolate flex min-h-[18rem] w-full items-center justify-center overflow-hidden rounded-xl bg-surface-subtle p-lg">
    <EffectCanvas className="absolute inset-0 -z-10">
      <Field />
      {props.children}
    </EffectCanvas>
    <h2 className="rounded-md bg-surface px-md py-sm text-center text-heading-lg text-fg">{heading}</h2>
  </section>
);

/** The default: vertical flutes 36 px wide, refraction 0.5, a little dispersion and a soft highlight. */
export const Default = {
  render: () => (
    <Stage>
      <FlutedGlass />
    </Stage>
  ),
};

/** Under reduced motion the field below stops on its still; the glass does not move on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <FlutedGlass />
      </Stage>
    </div>
  ),
};

/** `angle={90}` and 18 px flutes: fine horizontal reeds. */
export const Horizontal = {
  render: () => (
    <Stage>
      <FlutedGlass angle={90} size={18} />
    </Stage>
  ),
};

/** Wide flutes with strong refraction and dispersion: the colors split at each flute's edge. */
export const Strong = {
  render: () => (
    <Stage>
      <FlutedGlass size={80} refraction={1.4} dispersion={0.35} highlight={0.6} />
    </Stage>
  ),
};

/** The glass clears as the canvas passes through the viewport: `refraction` bound to scroll, down to 0. */
export const ScrollBound = {
  render: () => (
    <Stage>
      <FlutedGlass refraction={{ bind: "scroll", to: [1, 0] }} />
    </Stage>
  ),
};
