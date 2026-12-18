import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { ShapeRoundedBox } from "@/components/ui/effects/shape-rounded-box";
import { TextMask } from "@/components/ui/effects/text-mask";
import { sample } from "@/lib/sample";
import { Neon } from "./neon";

// A sign: neon reads a shape layer (`shape`), here a heading's letters (text-mask) and a rounded frame.
export default {
  title: "Effects/Neon",
  tags: ["immersive"],
};

const title = sample({ en: "Open late", ko: "늦게까지 영업" });

// Neon needs darkness around it: a wall that is the inverse surface in the light theme and the surface in the dark
// one, so the sign is dark in both. Without the canvas the section's own inverse colors keep the heading readable.
const wall = defineEffect({
  name: "neon-story-wall",
  kind: "generator",
  tier: "T1",
  description: { en: "A dark wall for the neon stories", ko: "neon 스토리용 어두운 벽" },
  props: { colors: { type: "colors", default: ["--color-surface-inverse", "--color-surface"], min: 2, max: 2 } },
  uses: ["color.oklab"],
  themes: { light: "own" },
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  return vec4(color_oklabToLinear(c.dark > 0.5 ? p_colors[1].xyz : p_colors[0].xyz), 1.0);
}
`,
});
const Wall = layer(wall);

/** A dark panel with a heading the tube follows; the heading's own text is hidden while the canvas draws it. */
const Sign = (props: { children: ReactNode }) => (
  <section className="relative isolate flex min-h-[18rem] w-full items-center justify-center overflow-hidden rounded-xl bg-surface-inverse px-lg py-2xl">
    <EffectCanvas poster="--color-surface-inverse" className="absolute inset-0 -z-10">
      <Wall />
      {props.children}
    </EffectCanvas>
    <h2 data-effect-anchor="title" className="text-display-md text-balance break-keep [overflow-wrap:anywhere] font-bold text-fg-inverse data-effect-live:text-transparent">
      {title}
    </h2>
  </section>
);

/** Fill the tight counters of this small sign in `--color-primary`, a 22 px halo, a light buzz. */
export const Default = {
  render: () => (
    <Sign>
      <TextMask id="title" visible={false} />
      <Neon shape="title" width={0} />
    </Sign>
  ),
};

/** Under reduced motion the tube holds its still: lit, no flicker. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Sign>
        <TextMask id="title" visible={false} />
        <Neon shape="title" width={0} />
      </Sign>
    </div>
  ),
};

/** A warmer sign with a tighter halo and no flicker. */
export const Filled = {
  render: () => (
    <Sign>
      <TextMask id="title" visible={false} />
      <Neon shape="title" width={0} glow={16} flicker={0} color="--color-graphic-2" />
    </Sign>
  ),
};

/** Two tubes: the letters, and a rounded frame around them in a second color. */
export const Framed = {
  render: () => (
    <Sign>
      <TextMask id="title" visible={false} />
      <ShapeRoundedBox id="frame" visible={false} size={[0.86, 0.72]} radius={0.1} />
      <Neon shape="frame" color="--color-graphic-2" width={4} glow={28} flicker={0} />
      <Neon shape="title" width={0} />
    </Sign>
  ),
};

/** The sign switches on as the canvas first shows: `intensity` bound to intro. */
export const Intro = {
  render: () => (
    <Sign>
      <TextMask id="title" visible={false} />
      <Neon shape="title" intensity={{ bind: "intro", duration: "slow", to: [0, 1] }} flicker={0} />
    </Sign>
  ),
};
