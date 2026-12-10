import type * as React from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Reveal } from "./reveal";

export default {
  title: "Effects/Reveal",
  tags: ["immersive"],
};

/** What the stories reveal: a still field of three token colors, written for these stories only. */
const Field = layer(
  defineEffect({
    name: "reveal-story-field",
    kind: "generator",
    tier: "T1",
    description: { en: "A still field of three token colors", ko: "세 토큰 색의 멈춘 필드" },
    props: {
      colors: { type: "colors", default: ["--color-primary", "--color-info", "--color-surface-inverse"], min: 3, max: 3 },
    },
    uses: ["color.oklab", "noise.value2"],
    glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = c.uv * vec2(c.aspect, 1.0);
  float n = noise_value2(p * 3.0);
  float t = clamp(0.8 * c.uv.x + 0.4 * n - 0.1, 0.0, 1.0);
  vec3 lab = t < 0.5 ? mix(p_colors[0].xyz, p_colors[1].xyz, t * 2.0) : mix(p_colors[1].xyz, p_colors[2].xyz, t * 2.0 - 1.0);
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
  }),
);

const label = () => sample({ en: "Product preview", ko: "제품 미리보기" });

const Panel = (props: { children: React.ReactNode; tall?: boolean }) => (
  <div className={props.tall ? "relative h-svh w-full" : "relative h-[16rem] w-full rounded-lg bg-surface-muted"}>
    <EffectCanvas label={label()} className="absolute inset-0">
      <Field />
      {props.children}
    </EffectCanvas>
  </div>
);

/** A card-sized rounded box opening to the whole canvas when it first shows (an `intro` binding). */
export const Default = {
  render: () => (
    <Panel>
      <Reveal shape="rounded-box" open={{ bind: "intro", duration: "slow", to: [0, 1] }} />
    </Panel>
  ),
};

/** A circle from the lower left corner. */
export const Circle = {
  render: () => (
    <Panel>
      <Reveal shape="circle" center={[0.2, 0.2]} open={{ bind: "intro", to: [0, 1] }} />
    </Panel>
  ),
};

/** A wipe travelling upward, with a soft edge. */
export const Wipe = {
  render: () => (
    <Panel>
      <Reveal shape="wipe" angle={90} softness={24} open={{ bind: "intro", to: [0, 1] }} />
    </Panel>
  ),
};

/** A noise dissolve, held half open to show the pattern. */
export const Dissolve = {
  render: () => (
    <Panel>
      <Reveal shape="dissolve" open={0.5} scale={64} />
    </Panel>
  ),
};

/**
 * A full-stage reveal that follows the canvas through the viewport (a `scroll` binding without a scene): the
 * box opens as the page scrolls, drawn in the shader, never with `clip-path`.
 */
export const ScrollBound = {
  render: () => (
    <div className="flex flex-col">
      <div className="h-[16rem]" />
      <Panel tall>
        <Reveal shape="rounded-box" radius={32} start={[0.5, 0.4]} open={{ bind: "scroll", from: [0.1, 0.5], to: [0, 1], ease: "out" }} />
      </Panel>
      <div className="h-[16rem]" />
    </div>
  ),
  flow: () => [{ scroll: { to: { progress: 0 } } }, { scroll: { to: { progress: 0.3 } } }, { scroll: { to: { progress: 0.5 } } }, { scroll: { to: { progress: 1 } } }],
};

/** Reduced motion: the binding takes its end value, so the mask is fully open from the start. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Panel>
        <Reveal shape="rounded-box" open={{ bind: "intro", to: [0, 1] }} />
      </Panel>
    </div>
  ),
};
