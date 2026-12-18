import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { defineEffect, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { ShapeCircle } from "./shape-circle";

// A shape draws nothing worth seeing on its own: these stories cut a slow color field with it (`mask`).
export default {
  title: "Effects/Shape: circle",
  tags: ["immersive"],
};

// Two token colors drifting across each other, so the masked area shows motion and the edge shows its antialiasing.
const field = defineEffect({
  name: "shape-circle-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the shape-circle stories", ko: "shape-circle 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary", "--color-graphic-2"], min: 2, max: 2 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float t = 0.5 + 0.5 * sin(p.x * 3.0 + p.y * 2.0 + c.time * 0.6);
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, t)), 1.0);
}
`,
});
const Field = layer(field);

/** `children` are the canvas's layers; `content` is page content in front of it. */
const Panel = (props: { children: ReactNode; content?: ReactNode; className?: string }) => (
  <div className={`relative h-[18rem] w-full overflow-hidden rounded-xl bg-surface-subtle ${props.className ?? ""}`}>
    <StudyCanvas className="absolute inset-0">{props.children}</StudyCanvas>
    {props.content}
  </div>
);

/** The default circle (a quarter of the shorter side, centred) as the mask of a color field. */
export const Default = {
  render: () => (
    <Panel>
      <ShapeCircle id="disc" visible={false} />
      <Field mask="disc" />
    </Panel>
  ),
};

/** Under reduced motion the field stops on its still; the circle is unchanged. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Panel>
        <ShapeCircle id="disc" visible={false} />
        <Field mask="disc" />
      </Panel>
    </div>
  ),
};

/** `maskMode="invert"`: the field everywhere but the circle, a porthole onto the page. */
export const Cutout = {
  render: () => (
    <Panel>
      <ShapeCircle id="hole" visible={false} radius={0.3} />
      <Field mask="hole" maskMode="invert" />
    </Panel>
  ),
};

/** Two circles joined by `with` and a 30 px `smooth`: a soft union, like two drops touching. */
export const SmoothUnion = {
  render: () => (
    <Panel>
      <ShapeCircle id="left" visible={false} center={[0.38, 0.5]} radius={0.22} />
      <ShapeCircle id="pair" visible={false} center={[0.62, 0.5]} radius={0.18} with="left" smooth={30} />
      <Field mask="pair" />
    </Panel>
  ),
};

/** `combine="subtract"`: a crescent, the second circle taken out of the first. */
export const Subtract = {
  render: () => (
    <Panel>
      <ShapeCircle id="bite" visible={false} center={[0.58, 0.58]} radius={0.24} />
      <ShapeCircle id="moon" visible={false} radius={0.3} with="bite" combine="subtract" />
      <Field mask="moon" />
    </Panel>
  ),
};

const badge = sample({ en: "New", ko: "신규" });

/**
 * `units="anchor"`: the circle sits on the element marked `data-effect-anchor="badge"`, wherever the layout puts it.
 * The field here is the primary pair, so `text-on-primary` reads on it.
 */
export const Anchored = {
  render: () => (
    <Panel
      className="flex items-center justify-end p-2xl"
      content={
        <span data-effect-anchor="badge" className="relative px-md py-xs text-body-md font-semibold text-on-primary">
          {badge}
        </span>
      }
    >
      <ShapeCircle id="badge" visible={false} units="anchor" radius={0.9} />
      <Field mask="badge" colors={["--color-primary", "--color-primary-hover"]} />
    </Panel>
  ),
};

/** The radius grows from nothing to most of the panel as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <ShapeCircle id="grow" visible={false} radius={{ bind: "scroll", to: [0.05, 0.6] }} />
        <Field mask="grow" />
      </Panel>
    </ScrollStudy>
  ),
};
