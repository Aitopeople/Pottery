import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { Trail } from "./trail";

// The pointer paints over what is below: move a mouse over a panel to draw. On touch and under reduced motion
// nothing is painted and the panel shows what is below unchanged.
export default {
  title: "Effects/Trail",
  tags: ["immersive"],
};

const field = defineEffect({
  name: "trail-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the trail stories", ko: "trail 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary-subtle", "--color-surface-subtle"], min: 2, max: 2 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float t = 0.5 + 0.5 * sin(p.x * 2.5 + p.y * 1.5 + c.time * 0.4);
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, t)), 1.0);
}
`,
});
const Field = layer(field);

const Panel = (props: { children: ReactNode }) => (
  <div className="relative h-[18rem] w-full overflow-hidden rounded-xl bg-surface-subtle">
    <EffectCanvas className="absolute inset-0">{props.children}</EffectCanvas>
  </div>
);

/** The default: a 28 px `--color-primary` stroke over a soft field, fading to 37 % in 0.7 s. */
export const Default = {
  render: () => (
    <Panel>
      <Field />
      <Trail />
    </Panel>
  ),
};

/** Under reduced motion there is no pointer: the field shows unchanged. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Panel>
        <Field />
        <Trail />
      </Panel>
    </div>
  ),
};

/** A wide, soft brush that lingers for 2.5 s in a second color. */
export const Brush = {
  render: () => (
    <Panel>
      <Field />
      <Trail width={80} softness={1} fade={2500} color="--color-graphic-2" />
    </Panel>
  ),
};
