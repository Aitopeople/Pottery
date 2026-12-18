import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { defineEffect, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { ShapeRoundedBox } from "./shape-rounded-box";

// A shape draws nothing worth seeing on its own: these stories cut a slow color field with it (`mask`).
export default {
  title: "Effects/Shape: rounded box",
  tags: ["immersive"],
};

// Two token colors drifting diagonally, so the masked area shows motion and the corners show their antialiasing.
const field = defineEffect({
  name: "shape-rounded-box-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the shape-rounded-box stories", ko: "shape-rounded-box 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary", "--color-graphic-2"], min: 2, max: 2 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float t = 0.5 + 0.5 * sin(p.x * 3.0 - p.y * 2.0 + c.time * 0.6);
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

/** The default box: 0.6 × 0.5 of the canvas, corner radius 0.06 of the shorter side, centred. */
export const Default = {
  render: () => (
    <Panel>
      <ShapeRoundedBox id="box" visible={false} />
      <Field mask="box" />
    </Panel>
  ),
};

/** Under reduced motion the field stops on its still; the box is unchanged. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Panel>
        <ShapeRoundedBox id="box" visible={false} />
        <Field mask="box" />
      </Panel>
    </div>
  ),
};

/** A frame: the field everywhere but a window in the middle (`maskMode="invert"`). */
export const Frame = {
  render: () => (
    <Panel>
      <ShapeRoundedBox id="frame" visible={false} size={[0.86, 0.76]} radius={0.08} />
      <Field mask="frame" maskMode="invert" />
    </Panel>
  ),
};

const card = {
  title: sample({ en: "Quarterly report", ko: "분기 보고서" }),
  body: sample({ en: "The field fills the card's own box, corners included.", ko: "필드가 카드의 상자를 모서리까지 그대로 채운다." }),
};

/**
 * `units="anchor"`: the box covers the card marked `data-effect-anchor="card"`, wherever the layout puts it. The
 * field here is the primary pair, so `text-on-primary` reads on it.
 */
export const Anchored = {
  render: () => (
    <Panel
      className="flex items-center justify-center p-xl"
      content={
        <div data-effect-anchor="card" className="relative flex max-w-(--container-sm) flex-col gap-xs rounded-lg p-lg text-on-primary">
          <p className="text-heading-sm font-semibold">{card.title}</p>
          <p className="text-body-md">{card.body}</p>
        </div>
      }
    >
      <ShapeRoundedBox id="card" visible={false} units="anchor" size={[1, 1]} radius={0.12} />
      <Field mask="card" colors={["--color-primary", "--color-primary-hover"]} />
    </Panel>
  ),
};

/** The corners round from square into a pill as the canvas passes through the viewport (the radius stops at half the shorter side). */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <ShapeRoundedBox id="open" visible={false} size={[0.8, 0.4]} radius={{ bind: "scroll", to: [0, 0.4] }} />
        <Field mask="open" />
      </Panel>
    </ScrollStudy>
  ),
};
