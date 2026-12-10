import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Ripple } from "./ripple";

// Decorative panels: the ripple bends a striped field drawn under a heading on a card.
export default {
  title: "Effects/Ripple",
  tags: ["immersive"],
};

// Slowly moving diagonal stripes and a soft blob: hard edges, so a warp or a gather shows. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "ripple-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the ripple stories", ko: "ripple 스토리용 테스트 필드" },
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

const heading = sample({ en: "Waves spread from the center", ko: "가운데에서 물결이 퍼진다" });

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

/** The default: gentle waves moving outward from the center. */
export const Default = {
  render: () => (
    <Stage>
      <Ripple />
    </Stage>
  ),
};

/** Fewer, larger waves that reach farther. */
export const Strong = {
  render: () => (
    <Stage>
      <Ripple amplitude={0.035} frequency={6} decay={0.6} />
    </Stage>
  ),
};

/** `follow`: the waves start under the pointer while there is one (a fine pointer only), else at the center. */
export const FollowPointer = {
  render: () => (
    <Stage>
      <Ripple follow amplitude={0.02} />
    </Stage>
  ),
};

/** A ring sent out from the center as the canvas passes through the viewport. */
export const ScrollFront = {
  render: () => (
    <Stage>
      <Ripple amplitude={0.03} decay={0.5} reach={{ bind: "scroll", to: [0, 1.6] }} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Ripple />
      </Stage>
    </div>
  ),
};
