import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { TextMask } from "./text-mask";

// A heading filled with a moving color field. The heading stays real text: it is read, selected and translated as
// usual, and its own letters turn transparent only while the canvas draws them (`data-effect-live`).
export default {
  title: "Effects/Text mask",
  tags: ["immersive"],
};

// Two text colors sweeping across the heading. The letters are text, so the field keeps to tokens made for text on
// a surface (`*-fg`): every point of the sweep clears 4.5:1 on the section in both themes. A chart color such as
// `--color-graphic-2` does not change with the theme and measured 2.1:1 here in the light one.
const field = defineEffect({
  name: "text-mask-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the text-mask stories", ko: "text-mask 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary-fg", "--color-success-fg"], min: 2, max: 2 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float t = 0.5 + 0.5 * sin(p.x * 3.0 + p.y * 1.5 - c.time * 0.7);
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, t)), 1.0);
}
`,
});
const Field = layer(field);

const copy = {
  title: sample({ en: "Made to be read", ko: "읽히도록 만든 글자" }),
  body: sample({ en: "The heading is still text: select it, copy it, read it aloud.", ko: "제목은 여전히 텍스트다. 선택하고, 복사하고, 소리 내어 읽을 수 있다." }),
};

/** A hero heading: the canvas draws the field inside its letters; the text under it is hidden once it does. */
const Hero = (props: { children: ReactNode }) => (
  <section className="relative isolate flex min-h-[20rem] w-full flex-col items-center justify-center gap-md overflow-hidden rounded-xl bg-surface-subtle px-lg py-2xl text-center">
    <EffectCanvas poster="--color-surface-subtle" className="absolute inset-0 -z-10">{props.children}</EffectCanvas>
    <h1 data-effect-anchor="title" className="text-display-md font-bold text-fg data-effect-live:text-transparent">
      {copy.title}
    </h1>
    <p className="text-body-lg text-fg-subtle">{copy.body}</p>
  </section>
);

export const Default = {
  render: () => (
    <Hero>
      <TextMask id="title" visible={false} />
      <Field mask="title" />
    </Hero>
  ),
};

/** Under reduced motion the field stops on its still; the letters are unchanged. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Hero>
        <TextMask id="title" visible={false} />
        <Field mask="title" />
      </Hero>
    </div>
  ),
};

/** `grow={3}`: the outline moves 3 px out, so thin letters read heavier. */
export const Bold = {
  render: () => (
    <Hero>
      <TextMask id="title" visible={false} grow={3} />
      <Field mask="title" />
    </Hero>
  ),
};

/** The letters swell from thin to full weight as the canvas first shows (`grow` bound to intro). */
export const Intro = {
  render: () => (
    <Hero>
      <TextMask id="title" visible={false} grow={{ bind: "intro", to: [-3, 0] }} />
      <Field mask="title" />
    </Hero>
  ),
};
