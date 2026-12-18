import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { defineEffect, layer } from "@/lib/effects";
import { ShapeCapsule } from "./shape-capsule";

// A shape draws nothing worth seeing on its own: these stories cut a slow color field with it (`mask`).
export default {
  title: "Effects/Shape: capsule",
  tags: ["immersive"],
};

// Two token colors sliding along x, so a stroke shows its length.
const field = defineEffect({
  name: "shape-capsule-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the shape-capsule stories", ko: "shape-capsule 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary", "--color-graphic-2"], min: 2, max: 2 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float t = 0.5 + 0.5 * sin(p.x * 4.0 - c.time * 0.8);
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, t)), 1.0);
}
`,
});
const Field = layer(field);

const Panel = (props: { children: ReactNode }) => (
  <div className="relative h-[18rem] w-full overflow-hidden rounded-xl bg-surface-subtle">
    <StudyCanvas className="absolute inset-0">{props.children}</StudyCanvas>
  </div>
);

/** The default pill: from 0.3 to 0.7 across the middle, radius 0.08 of the shorter side. */
export const Default = {
  render: () => (
    <Panel>
      <ShapeCapsule id="pill" visible={false} />
      <Field mask="pill" />
    </Panel>
  ),
};

/** Under reduced motion the field stops on its still; the pill is unchanged. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Panel>
        <ShapeCapsule id="pill" visible={false} />
        <Field mask="pill" />
      </Panel>
    </div>
  ),
};

/** A diagonal stroke: any two points, so a capsule draws a line segment of any angle. */
export const Stroke = {
  render: () => (
    <Panel>
      <ShapeCapsule id="stroke" visible={false} from={[0.2, 0.2]} to={[0.8, 0.8]} radius={0.03} />
      <Field mask="stroke" />
    </Panel>
  ),
};

/** A thin line that swells into a wide band as the canvas passes through the viewport: `radius` bound to scroll. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <ShapeCapsule id="bar" visible={false} from={[0.15, 0.5]} to={[0.85, 0.5]} radius={{ bind: "scroll", to: [0.01, 0.3] }} />
        <Field mask="bar" />
      </Panel>
    </ScrollStudy>
  ),
};

/** Two crossed capsules joined with a 15 px `smooth` union: a soft plus. */
export const Plus = {
  render: () => (
    <Panel>
      <ShapeCapsule id="v" visible={false} from={[0.5, 0.25]} to={[0.5, 0.75]} radius={0.06} />
      <ShapeCapsule id="plus" visible={false} from={[0.36, 0.5]} to={[0.64, 0.5]} radius={0.06} with="v" smooth={15} />
      <Field mask="plus" />
    </Panel>
  ),
};
