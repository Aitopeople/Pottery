import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Chromatic } from "./chromatic";

// Decorative panels: the aberration splits a striped field drawn under a heading on a card.
export default {
  title: "Effects/Chromatic",
  tags: ["immersive"],
};

// Slowly moving diagonal stripes and a soft blob: hard edges, so a warp or a gather shows. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "chromatic-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the chromatic stories", ko: "chromatic 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-surface-inverse", "--color-primary", "--color-graphic-2"], min: 3, max: 3 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float s = smoothstep(0.45, 0.55, 0.5 + 0.5 * sin((p.x + p.y) * 28.0 + c.time * 0.6));
  vec2 b = vec2(0.25 * sin(c.time * 0.3), 0.1 * cos(c.time * 0.4));
  vec3 lab = mix(p_colors[0].xyz, p_colors[1].xyz, s);
  lab = mix(lab, p_colors[2].xyz, exp(-9.0 * dot(p - b, p - b)));
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
});
const Field = layer(field);

const heading = sample({ en: "Red and blue drift apart", ko: "빨강과 파랑이 갈라진다" });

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

/** The default: fringes that grow toward the edges and vanish at the center. */
export const Default = {
  render: () => (
    <Stage>
      <Chromatic />
    </Stage>
  ),
};

/** The top of the range: wide fringes, a glitch look. */
export const Strong = {
  render: () => (
    <Stage>
      <Chromatic amount={0.03} />
    </Stage>
  ),
};

/** `falloff` 0: the same offset everywhere, centered nowhere. */
export const Uniform = {
  render: () => (
    <Stage>
      <Chromatic falloff={0} amount={0.006} />
    </Stage>
  ),
};

/** Fringes that open while the page scrolls fast and close when it stops. */
export const ScrollVelocity = {
  render: () => (
    <Stage>
      <Chromatic amount={{ bind: "scroll-velocity", to: [0.002, 0.03] }} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Chromatic />
      </Stage>
    </div>
  ),
};
