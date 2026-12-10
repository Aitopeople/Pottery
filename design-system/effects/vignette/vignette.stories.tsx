import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Vignette } from "./vignette";

// Decorative panels: the vignette shapes a field drawn under a heading on a card.
export default {
  title: "Effects/Vignette",
  tags: ["immersive"],
};

// Two soft color blobs drifting over a base color, spanning dark to light, so tone changes show. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "vignette-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the vignette stories", ko: "vignette 스토리용 테스트 필드" },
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

const heading = sample({ en: "Light falls off toward the corners", ko: "모서리로 갈수록 빛이 줄어든다" });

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

/** The default: corners darken toward 40% of the color below. */
export const Default = {
  render: () => (
    <Stage>
      <Vignette />
    </Stage>
  ),
};

/** `fade`: the corners turn transparent, so the panel's own surface shows through. */
export const Fade = {
  render: () => (
    <Stage>
      <Vignette mode="fade" strength={1} />
    </Stage>
  ),
};

/** `tint`: the corners mix toward the page surface token, so the panel melts into the page. */
export const Tint = {
  render: () => (
    <Stage>
      <Vignette mode="tint" strength={0.9} radius={0.5} />
    </Stage>
  ),
};

/** A tighter ellipse around a point left of center, as a spotlight on one side. */
export const OffCenter = {
  render: () => (
    <Stage>
      <Vignette center={[0.3, 0.55]} radius={0.35} softness={0.5} strength={0.8} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Vignette />
      </Stage>
    </div>
  ),
};
