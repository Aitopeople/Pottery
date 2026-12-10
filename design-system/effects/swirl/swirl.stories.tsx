import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Swirl } from "./swirl";

// Decorative panels: the swirl twists a striped field drawn under a heading on a card.
export default {
  title: "Effects/Swirl",
  tags: ["immersive"],
};

// Slowly moving diagonal stripes and a soft blob: hard edges, so a warp or a gather shows. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "swirl-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the swirl stories", ko: "swirl 스토리용 테스트 필드" },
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

const heading = sample({ en: "Stirred around the center", ko: "가운데를 중심으로 휘저었다" });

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

/** The default: a turn of 1.5 radians at the center, falling to none at 0.6 of the short side. */
export const Default = {
  render: () => (
    <Stage>
      <Swirl />
    </Stage>
  ),
};

/** `polar`: the field wrapped around the center, mirrored once so it meets itself without a seam. */
export const Polar = {
  render: () => (
    <Stage>
      <Swirl mode="polar" radius={0.7} amount={2} />
    </Stage>
  ),
};

/** A stronger turn over the whole canvas, the other way. */
export const Wide = {
  render: () => (
    <Stage>
      <Swirl amount={-4} radius={1.2} />
    </Stage>
  ),
};

/** `amount` bound to time: the swirl keeps winding up, slowly. */
export const Spinning = {
  render: () => (
    <Stage>
      <Swirl amount={{ bind: "time", speed: 0.4 }} />
    </Stage>
  ),
};

/** The twist builds as the canvas passes through the viewport. */
export const ScrollTwist = {
  render: () => (
    <Stage>
      <Swirl amount={{ bind: "scroll", to: [0, 4] }} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Swirl />
      </Stage>
    </div>
  ),
};
