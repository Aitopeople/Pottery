import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Dither } from "./dither";

// Decorative panels: the dither redraws a field under a heading on a card.
export default {
  title: "Effects/Dither",
  tags: ["immersive"],
};

// Two soft color blobs drifting over a base color, spanning dark to light, so tone changes show. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "dither-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the dither stories", ko: "dither 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary", "--color-graphic-2"], min: 3, max: 3 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 a = vec2(-0.35 + 0.12 * sin(c.time * 0.5), 0.12 * cos(c.time * 0.4));
  vec2 b = vec2(0.35 + 0.12 * cos(c.time * 0.3), -0.1 + 0.12 * sin(c.time * 0.6));
  vec3 lab = mix(p_colors[0].xyz, p_colors[1].xyz, exp(-5.0 * dot(p - a, p - a)));
  lab = mix(lab, p_colors[2].xyz, exp(-7.0 * dot(p - b, p - b)));
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
});
const Field = layer(field);

const heading = sample({ en: "Ordered dither, token palette", ko: "순서 디더, 토큰 팔레트" });

/** The field and the filter fill a panel; the heading sits on a card in front, as a hero's title would. */
function Stage({ children }: { children: ReactNode }) {
  return (
    <section className="relative isolate flex aspect-16/9 w-full items-center justify-center overflow-hidden rounded-lg bg-surface-subtle p-lg">
      <EffectCanvas className="absolute inset-0">
        <Field />
        {children}
      </EffectCanvas>
      <h2 className="relative rounded-md bg-surface px-md py-sm text-center text-heading-lg text-fg">{heading}</h2>
    </section>
  );
}

/** The default: a 4×4 Bayer matrix over three token colors, 2-device-pixel cells. */
export const Default = {
  render: () => (
    <Stage>
      <Dither />
    </Stage>
  ),
};

/** Two colors, the classic one-bit look. */
export const TwoTone = {
  render: () => (
    <Stage>
      <Dither colors={["--color-surface-inverse", "--color-graphic-2"]} />
    </Stage>
  ),
};

/** The 2×2 matrix: coarser, more visible pattern. */
export const Bayer2 = {
  render: () => (
    <Stage>
      <Dither matrix="2" pixel={3} />
    </Stage>
  ),
};

/** The 8×8 matrix: finer steps between the colors. */
export const Bayer8 = {
  render: () => (
    <Stage>
      <Dither matrix="8" />
    </Stage>
  ),
};

/** Cells of 6 device pixels: a chunky, low-resolution look. */
export const BigPixels = {
  render: () => (
    <Stage>
      <Dither pixel={6} contrast={1.3} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Dither />
      </Stage>
    </div>
  ),
};
