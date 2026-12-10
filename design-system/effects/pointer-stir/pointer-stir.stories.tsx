import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { PointerStir } from "./pointer-stir";

// The stir moves what is below it, so the stories draw striped color first: stripes show where they were dragged.
// Move a mouse over a panel to see it; on touch and under reduced motion the stripes stay straight.
export default {
  title: "Effects/Pointer stir",
  tags: ["immersive"],
};

const field = defineEffect({
  name: "pointer-stir-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the pointer-stir stories", ko: "pointer-stir 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary", "--color-primary-subtle", "--color-graphic-2"], min: 3, max: 3 } },
  uses: ["color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  // Diagonal bands, 40 px wide, three colors in turn.
  float k = fract((c.px.x + c.px.y) / 120.0) * 3.0;
  vec3 lab = k < 1.0 ? p_colors[0].xyz : k < 2.0 ? p_colors[1].xyz : p_colors[2].xyz;
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
});
const Field = layer(field);

const Panel = (props: { children: ReactNode }) => (
  <div className="relative h-[18rem] w-full overflow-hidden rounded-xl bg-surface-subtle">
    <EffectCanvas className="absolute inset-0">{props.children}</EffectCanvas>
  </div>
);

/** The default stir: a 90 px reach, strength 0.6, a slight swirl; a path stops stirring after 0.9 s. The warp sits above the layers it moves. */
export const Default = {
  render: () => (
    <Panel>
      <Field />
      <PointerStir />
    </Panel>
  ),
};

/** Under reduced motion there is no pointer: the stripes stay as they are. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Panel>
        <Field />
        <PointerStir />
      </Panel>
    </div>
  ),
};

/** A wide, strong stir that turns hard around the path and lingers for 2 s. */
export const Swirling = {
  render: () => (
    <Panel>
      <Field />
      <PointerStir radius={160} strength={1.2} swirl={0.9} life={2000} />
    </Panel>
  ),
};

/** A tight, quick stir: 40 px reach, gone in 0.4 s, like a fingertip. */
export const Fingertip = {
  render: () => (
    <Panel>
      <Field />
      <PointerStir radius={40} strength={0.9} swirl={0} life={400} />
    </Panel>
  ),
};
