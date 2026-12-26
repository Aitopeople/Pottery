import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { defineEffect, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { CursorLight } from "./cursor-light";

// A light over a dark, quiet field: move a mouse over a panel to see it follow. On touch and under reduced motion
// there is no pointer, and the light rests at `position` with `idle` of its strength (0 by default: no light).
export default {
  title: "Effects/Cursor light",
  tags: ["immersive"],
};

const field = defineEffect({
  name: "cursor-light-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the cursor-light stories", ko: "cursor-light 스토리용 테스트 필드" },
  // A surface that is dark in both themes: the inverse surface in the light theme, the surface in the dark one.
  props: { colors: { type: "colors", default: ["--color-surface-inverse", "--color-surface", "--color-primary"], min: 3, max: 3 } },
  uses: ["coord.aspect", "color.oklab"],
  themes: { light: "own" },
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  // A dark surface with a faint grid of dots, so the light has something to fall on.
  vec2 cell = fract(c.px / 24.0) - 0.5;
  float dot_ = 1.0 - smoothstep(0.06, 0.1, length(cell));
  vec3 dark = c.dark > 0.5 ? p_colors[1].xyz : p_colors[0].xyz;
  vec3 lab = mix(dark, p_colors[2].xyz, 0.35 * dot_);
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
});
const Field = layer(field);

const copy = {
  title: sample({ en: "Look closer", ko: "가까이 보기" }),
  body: sample({ en: "The light follows your pointer across the panel.", ko: "빛이 패널 위에서 포인터를 따라간다." }),
};

const Stage = (props: { children: ReactNode }) => (
  <section className="relative isolate flex min-h-[18rem] w-full items-center justify-center overflow-hidden rounded-xl bg-surface-inverse p-lg text-center">
    <StudyCanvas className="absolute inset-0 -z-10">
      <Field />
      {props.children}
    </StudyCanvas>
    <div className="flex flex-col gap-xs rounded-md bg-surface px-md py-sm">
      <h2 className="text-heading-lg font-semibold text-fg">{copy.title}</h2>
      <p className="text-body-md text-fg-subtle">{copy.body}</p>
    </div>
  </section>
);

/** The default: a 260 px light in `--color-decor-glow` that fades in when a mouse enters and out when it leaves. */
export const Default = {
  render: () => (
    <Stage>
      <CursorLight />
    </Stage>
  ),
};

/** Under reduced motion there is no pointer and no light. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <CursorLight />
      </Stage>
    </div>
  ),
};

/** `idle={0.5}`: without a pointer the light rests at `position` at half strength, so touch screens see it too. */
export const Resting = {
  render: () => (
    <Stage>
      <CursorLight idle={0.5} position={[0.5, 0.75]} radius={590} />
    </Stage>
  ),
};

/** `follow={false}`: a still light at `position` that brightens as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Stage>
        <CursorLight follow={false} position={[0.5, 0.8]} strength={{ bind: "scroll", to: [0, 1.4] }} radius={550} />
      </Stage>
    </ScrollStudy>
  ),
};
