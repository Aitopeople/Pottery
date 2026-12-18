import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { ShapeCircle } from "@/components/ui/effects/shape-circle";
import { SvgMask } from "@/components/ui/effects/svg-mask";
import { TextMask } from "@/components/ui/effects/text-mask";
import { sample } from "@/lib/sample";
import { LiquidMetal } from "./liquid-metal";

// Liquid metal reads a shape layer (`shape`): a logo (svg-mask), a heading (text-mask) or a primitive. The metal
// renders at half resolution; `mask` with the same shape gives it a full-resolution edge.
export default {
  title: "Effects/Liquid metal",
  tags: ["immersive"],
};

const name = sample({ en: "Pottery", ko: "포터리" });

/** A vessel mark drawn for these stories, the same as svg-mask's. */
const Logo = () => (
  <svg viewBox="0 0 120 120" role="img" aria-label={name} data-effect-anchor="logo" className="size-[12rem] fill-current text-fg data-effect-live:text-transparent">
    <path fillRule="evenodd" d="M40 10h40v8h-6v10c14 8 26 22 26 44 0 26-18 40-40 40S20 98 20 72c0-22 12-36 26-44V18h-6zM60 58a14 14 0 1 0 0.01 0zM60 64a8 8 0 1 1-0.01 0z" />
  </svg>
);

const Stage = (props: { children: ReactNode; content: ReactNode }) => (
  <section className="relative isolate flex min-h-[18rem] w-full items-center justify-center overflow-hidden rounded-xl bg-surface-subtle p-xl">
    <StudyCanvas poster="--color-surface-subtle" className="absolute inset-0 -z-10">{props.children}</StudyCanvas>
    {props.content}
  </section>
);

/** The default: neutral steel bands from the two text tokens flowing over a logo, every band readable on the page. */
export const Default = {
  render: () => (
    <Stage content={<Logo />}>
      <SvgMask id="logo" visible={false} />
      <LiquidMetal shape="logo" mask="logo" />
    </Stage>
  ),
};

/** Under reduced motion the bands hold their still (1.8 s in). */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage content={<Logo />}>
        <SvgMask id="logo" visible={false} />
        <LiquidMetal shape="logo" mask="logo" />
      </Stage>
    </div>
  ),
};

const title = sample({ en: "Forged", ko: "단조" });

/** A heading in metal: the bands bend around each letter's edge gradient, and every band clears 4.5:1 on the section. */
export const Heading = {
  render: () => (
    <Stage
      content={
        <h2 data-effect-anchor="title" className="text-display-md font-bold text-fg data-effect-live:text-transparent">
          {title}
        </h2>
      }
    >
      <TextMask id="title" visible={false} />
      <LiquidMetal shape="title" mask="title" repetition={4} />
    </Stage>
  ),
};

/** Brand-tinted metal on a disc: a circle has no edge gradient of its own, so a 40 px bevel is made from its distance. */
export const BrandDisc = {
  render: () => (
    <Stage content={null}>
      <ShapeCircle id="disc" visible={false} radius={0.38} />
      <LiquidMetal
        shape="disc"
        mask="disc"
        bevel={40}
        stops={[
          { color: "--color-primary", at: 0 },
          { color: "--color-primary-subtle", at: 0.35 },
          { color: "--color-graphic-2", at: 0.6 },
          { color: "--color-primary", at: 1 },
        ]}
      />
    </Stage>
  ),
};

/** The bands ripple harder as the canvas passes through the viewport: `distortion` bound to scroll. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Stage content={<Logo />}>
        <SvgMask id="logo" visible={false} />
        <LiquidMetal shape="logo" mask="logo" distortion={{ bind: "scroll", to: [0, 1.2] }} />
      </Stage>
    </ScrollStudy>
  ),
};
