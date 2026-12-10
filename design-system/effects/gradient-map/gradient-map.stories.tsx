import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { GradientMap } from "./gradient-map";

// Decorative panels: the gradient map recolors a field drawn under a heading on a card.
export default {
  title: "Effects/Gradient Map",
  tags: ["immersive"],
};

// Two soft color blobs drifting over a base color, spanning dark to light, so tone changes show. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "gradient-map-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the gradient-map stories", ko: "gradient-map 스토리용 테스트 필드" },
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

const heading = sample({ en: "One ramp recolors the field", ko: "램프 하나가 필드를 다시 칠한다" });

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

/** The default ramp: the inverse surface for shadows, primary for mid tones, its subtle tint for highlights. */
export const Default = {
  render: () => (
    <Stage>
      <GradientMap />
    </Stage>
  ),
};

/** Two stops: a duotone from the inverse surface to a light graphic blue. */
export const Duotone = {
  render: () => (
    <Stage>
      <GradientMap stops={[{ color: "--color-surface-inverse", at: 0 }, { color: "--color-graphic-2", at: 1 }]} />
    </Stage>
  ),
};

/** `stepped` with five stops: posterized bands instead of a smooth ramp. */
export const Stepped = {
  render: () => (
    <Stage>
      <GradientMap stepped stops={[{ color: "--color-surface-inverse", at: 0 }, { color: "--color-primary-hover", at: 0.25 }, { color: "--color-primary", at: 0.5 }, { color: "--color-graphic-2", at: 0.75 }, { color: "--color-primary-subtle", at: 1 }]} />
    </Stage>
  ),
};

/** `low` and `high` close in: the lightness between them spans the whole ramp, so contrast rises. */
export const NarrowRange = {
  render: () => (
    <Stage>
      <GradientMap low={0.35} high={0.75} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <GradientMap />
      </Stage>
    </div>
  ),
};
