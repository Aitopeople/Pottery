import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Tone } from "@/components/ui/effects/tone";
import { Bloom } from "./bloom";

// Decorative panels: the bloom spreads light from bright dots drawn under a heading on a card.
export default {
  title: "Effects/Bloom",
  tags: ["immersive"],
};

// Small bright dots on a base that is dark in both themes (the darker of two surface tokens), so only the dots glow. A filter changes what is below it, so the stories draw this field first.
const field = defineEffect({
  name: "bloom-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the bloom stories", ko: "bloom 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-surface-inverse", "--color-graphic-2", "--color-graphic-3", "--color-surface"], min: 4, max: 4 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // The darker of surface-inverse and surface is the base in either theme.
  vec3 lab = p_colors[0].x < p_colors[3].x ? p_colors[0].xyz : p_colors[3].xyz;
  // Eight dots above and below the middle, where the heading's card does not cover them.
  for (int i = 0; i < 8; i++) {
    float k = float(i);
    vec2 o = vec2(-0.75 + 0.214 * k, (i % 2 == 0 ? 0.3 : -0.3) + 0.05 * sin(k * 2.1 + c.time * 0.5));
    float d = length(p - o);
    lab = mix(lab, p_colors[1 + i % 2].xyz, 1.0 - smoothstep(0.04, 0.05, d));
  }
  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
});
const Field = layer(field);

const heading = sample({ en: "Light spills from the bright parts", ko: "밝은 곳에서 빛이 번진다" });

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

/** The default: a soft glow around the dots, threshold 0.1, intensity 1. */
export const Default = {
  render: () => (
    <Stage>
      <Bloom />
    </Stage>
  ),
};

/** `radius` 1: the glow reaches almost three times as far as at 0. */
export const Wide = {
  render: () => (
    <Stage>
      <Bloom radius={1} intensity={1.4} />
    </Stage>
  ),
};

/** A low threshold and high intensity: everything bright glows hard. */
export const Strong = {
  render: () => (
    <Stage>
      <Bloom threshold={0.02} intensity={2.5} />
    </Stage>
  ),
};

/** Bloom with `tone` above it: the added light is brought back with ACES instead of clipping. */
export const ToneMapped = {
  render: () => (
    <Stage>
      <Bloom intensity={2} />
      <Tone tonemap="aces" exposure={0.3} />
    </Stage>
  ),
};

/** The glow rises over the canvas's first 2.4 s on screen. */
export const IntroGlow = {
  render: () => (
    <Stage>
      <Bloom intensity={{ bind: "intro", duration: "slow", to: [0, 1.5] }} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Bloom />
      </Stage>
    </div>
  ),
};
