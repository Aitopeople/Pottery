import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Tone } from "./tone";

// Decorative panels: tone corrects a field drawn under a heading on a card.
export default {
  title: "Effects/Tone",
  tags: ["immersive"],
};

// Two soft color blobs drifting over a base color, spanning dark to light, so tone changes show. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "tone-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the tone stories", ko: "tone 스토리용 테스트 필드" },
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

const heading = sample({ en: "Exposure, contrast, saturation", ko: "노출, 대비, 채도" });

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

/** A gentle grade: a little brighter, more contrast and more color. */
export const Graded = {
  render: () => (
    <Stage>
      <Tone exposure={0.2} contrast={1.15} saturation={1.25} />
    </Stage>
  ),
};

/** One stop brighter: twice the light, as a camera would. */
export const Exposure = {
  render: () => (
    <Stage>
      <Tone exposure={1} />
    </Stage>
  ),
};

/** Contrast 1.6 around a mid grey: shadows deepen and highlights brighten, hues stay. */
export const Contrast = {
  render: () => (
    <Stage>
      <Tone contrast={1.6} />
    </Stage>
  ),
};

/** Saturation 0: OKLab chroma removed, leaving perceptual lightness only. */
export const Desaturated = {
  render: () => (
    <Stage>
      <Tone saturation={0} />
    </Stage>
  ),
};

/** Two stops over, brought back with the ACES curve instead of clipping. */
export const ToneMapped = {
  render: () => (
    <Stage>
      <Tone exposure={2} tonemap="aces" />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Tone exposure={0.2} contrast={1.15} saturation={1.25} />
      </Stage>
    </div>
  ),
};
