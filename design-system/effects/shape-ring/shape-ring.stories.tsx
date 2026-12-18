import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { defineEffect, layer } from "@/lib/effects";
import { ShapeRing } from "./shape-ring";

// A shape draws nothing worth seeing on its own: these stories cut a slow color field with it (`mask`).
export default {
  title: "Effects/Shape: ring",
  tags: ["immersive"],
};

// Two token colors turning around the middle, so an arc shows where it starts and ends.
const field = defineEffect({
  name: "shape-ring-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the shape-ring stories", ko: "shape-ring 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary", "--color-graphic-2"], min: 2, max: 2 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float t = 0.5 + 0.5 * sin(atan(p.y, p.x) + c.time * 0.8);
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

/** The default ring: radius 0.3 and thickness 0.04 of the shorter side, centred. */
export const Default = {
  render: () => (
    <Panel>
      <ShapeRing id="ring" visible={false} />
      <Field mask="ring" />
    </Panel>
  ),
};

/** Under reduced motion the field stops on its still; the ring is unchanged. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Panel>
        <ShapeRing id="ring" visible={false} />
        <Field mask="ring" />
      </Panel>
    </div>
  ),
};

/** `arc={250}`: an open arc with round caps, its gap at the bottom (`angle` 90 points the middle up). */
export const Arc = {
  render: () => (
    <Panel>
      <ShapeRing id="arc" visible={false} arc={250} thickness={0.07} />
      <Field mask="arc" />
    </Panel>
  ),
};

/**
 * A progress ring that fills clockwise from the top as the canvas passes through the viewport: `arc` and `angle`
 * bound to scroll, joined to a thin full ring as its track so the empty state still shows where it will fill.
 */
export const ScrollProgress = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <ShapeRing id="track" visible={false} thickness={0.012} />
        <ShapeRing id="progress" visible={false} thickness={0.05} with="track" arc={{ bind: "scroll", to: [0, 360] }} angle={{ bind: "scroll", to: [90, -90] }} />
        <Field mask="progress" />
      </Panel>
    </ScrollStudy>
  ),
};

/** An orbit: a thin ring joined (`with`, `combine="union"`) to a small, thick ring that sits on its top like a moon. */
export const Orbit = {
  render: () => (
    <Panel>
      <ShapeRing id="moon" visible={false} center={[0.5, 0.8]} radius={0.05} thickness={0.05} />
      <ShapeRing id="orbit" visible={false} radius={0.3} thickness={0.015} with="moon" combine="union" />
      <Field mask="orbit" />
    </Panel>
  ),
};
