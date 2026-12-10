import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Halftone } from "./halftone";

// Decorative panels: the halftone screens a field drawn under a heading on a card.
export default {
  title: "Effects/Halftone",
  tags: ["immersive"],
};

// Two soft color blobs drifting over a base color, spanning dark to light, so tone changes show. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "halftone-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the halftone stories", ko: "halftone 스토리용 테스트 필드" },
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

const heading = sample({ en: "Printed with a dot screen", ko: "망점으로 찍은 인쇄" });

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

/** The default: ink dots on paper (the foreground and surface tokens), 8 px cells at 45°. */
export const Default = {
  render: () => (
    <Stage>
      <Halftone />
    </Stage>
  ),
};

/** `color`: dots keep the color below; the panel shows between them. */
export const ColorDots = {
  render: () => (
    <Stage>
      <Halftone mode="color" size={10} />
    </Stage>
  ),
};

/** `cmyk`: four screens at 15°, 75°, 0° and 45°, printed on white. */
export const Cmyk = {
  render: () => (
    <Stage>
      <Halftone mode="cmyk" size={7} />
    </Stage>
  ),
};

/** Large 18 px cells at 15°: a poster screen. */
export const Coarse = {
  render: () => (
    <Stage>
      <Halftone size={18} angle={15} />
    </Stage>
  ),
};

/** Cells shrink from 24 px to 6 px as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <Stage>
      <Halftone size={{ bind: "scroll", to: [24, 6] }} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Halftone />
      </Stage>
    </div>
  ),
};
