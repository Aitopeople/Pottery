import type { ReactNode } from "react";
import { defineEffect, EffectCanvas, layer } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { SvgMask } from "./svg-mask";

// A logo filled with a moving color field. The logo stays in the DOM with its name for assistive technology and
// turns transparent only while the canvas draws it (`data-effect-live`).
export default {
  title: "Effects/SVG mask",
  tags: ["immersive"],
};

// Two text colors sweeping across the logo: tokens made for marks on a surface (`*-fg`), so every point of the
// sweep clears 3:1 on the section in both themes.
const field = defineEffect({
  name: "svg-mask-story-field",
  kind: "generator",
  tier: "T1",
  description: { en: "A test field for the svg-mask stories", ko: "svg-mask 스토리용 테스트 필드" },
  props: { colors: { type: "colors", default: ["--color-primary-fg", "--color-success-fg"], min: 2, max: 2 } },
  uses: ["coord.aspect", "color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float t = 0.5 + 0.5 * sin(p.x * 2.0 + p.y * 3.0 - c.time * 0.7);
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, t)), 1.0);
}
`,
});
const Field = layer(field);

const name = sample({ en: "Pottery", ko: "포터리" });

/** A vessel mark drawn for these stories: a body, a neck and a lip, with a ring cut through the body. */
const Logo = (props: { className?: string }) => (
  <svg
    viewBox="0 0 120 120"
    role="img"
    aria-label={name}
    data-effect-anchor="logo"
    className={`size-[12rem] fill-current text-fg data-effect-live:text-transparent ${props.className ?? ""}`}
  >
    <path fillRule="evenodd" d="M40 10h40v8h-6v10c14 8 26 22 26 44 0 26-18 40-40 40S20 98 20 72c0-22 12-36 26-44V18h-6zM60 58a14 14 0 1 0 0.01 0zM60 64a8 8 0 1 1-0.01 0z" />
  </svg>
);

const Stage = (props: { children: ReactNode }) => (
  <section className="relative isolate flex min-h-[18rem] w-full items-center justify-center overflow-hidden rounded-xl bg-surface-subtle p-xl">
    <EffectCanvas poster="--color-surface-subtle" className="absolute inset-0 -z-10">{props.children}</EffectCanvas>
    <Logo />
  </section>
);

/** The logo as a mask: the field shows only inside it. */
export const Default = {
  render: () => (
    <Stage>
      <SvgMask id="logo" visible={false} />
      <Field mask="logo" />
    </Stage>
  ),
};

/** Under reduced motion the field stops on its still; the logo is unchanged. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <SvgMask id="logo" visible={false} />
        <Field mask="logo" />
      </Stage>
    </div>
  ),
};

/** `grow={6}`: the outline moves 6 px out, a rounded halo around the mark. */
export const Grown = {
  render: () => (
    <Stage>
      <SvgMask id="logo" visible={false} grow={6} />
      <Field mask="logo" />
    </Stage>
  ),
};

/** `maskMode="invert"`: the field everywhere but the logo, a knockout. */
export const Knockout = {
  render: () => (
    <Stage>
      <SvgMask id="logo" visible={false} />
      <Field mask="logo" maskMode="invert" />
    </Stage>
  ),
};
