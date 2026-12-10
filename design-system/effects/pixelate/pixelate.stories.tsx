import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Pixelate } from "./pixelate";

// Decorative panels: the pixelation redraws a striped field under a heading on a card.
export default {
  title: "Effects/Pixelate",
  tags: ["immersive"],
};

// Slowly moving diagonal stripes and a soft blob: hard edges, so a warp or a gather shows. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "pixelate-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the pixelate stories", ko: "pixelate 스토리용 테스트 필드" },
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

// A warp above the gather, for the UnderSwirl story: it has to sample the gather's output, a pass of its own.
const swirlAbove = defineEffect({
  name: "pixelate-story-swirl",
  kind: "warp",
  tier: "T1",
  description: { en: "A swirl for the pixelate stories", ko: "픽셀화 스토리용 스월" },
  uses: ["coord.aspect", "coord.rotate2"],
  glsl: /* glsl */ `
vec2 effect(Ctx c, vec2 uv) {
  vec2 d = coord_aspect(uv, c.aspect);
  float f = 1.0 - clamp(length(d) / 0.6, 0.0, 1.0);
  return coord_aspectInverse(coord_rotate2(d, 2.0 * f * f), c.aspect);
}
`,
});
const SwirlAbove = layer(swirlAbove);

const heading = sample({ en: "Big pixels", ko: "큰 픽셀" });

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

/** The default: 12 px square cells, centered on the canvas. */
export const Default = {
  render: () => (
    <Stage>
      <Pixelate />
    </Stage>
  ),
};

/** `circle` with a gap: round dots like an LED wall, the panel between them. */
export const Circles = {
  render: () => (
    <Stage>
      <Pixelate shape="circle" size={14} gap={0.15} />
    </Stage>
  ),
};

/** Cells shrink from 40 px to sharp as the canvas passes through the viewport. */
export const ScrollResolve = {
  render: () => (
    <Stage>
      <Pixelate size={{ bind: "scroll", to: [40, 1] }} />
    </Stage>
  ),
};

/** A swirl above the pixelation: it twists the pixels, at the cost of a third pass (README rule 3). */
export const UnderSwirl = {
  render: () => (
    <Stage>
      <Pixelate size={16} />
      <SwirlAbove />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Pixelate />
      </Stage>
    </div>
  ),
};
