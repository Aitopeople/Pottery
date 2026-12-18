import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { sample } from "@/lib/sample";
import { GrainGradient } from "./grain-gradient";

export default {
  title: "Effects/Grain gradient",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Print-grade color, on screen", ko: "인쇄물 같은 색을 화면에" }),
  body: sample({
    en: "Flat bands of your brand colors, broken up by a fine grain at every edge.",
    ko: "브랜드 색의 평평한 띠를, 경계마다 고운 그레인이 흩뜨린다.",
  }),
};

/**
 * A hero with its copy in the upper half: the wave puts the first colors (the page surface, then soft decor) at the
 * top, where the text sits, and rolls the strongest color along the bottom like a horizon.
 */
const Hero = () => (
  <section className="relative isolate flex min-h-[28rem] w-full flex-col items-center overflow-hidden rounded-xl px-lg pt-3xl pb-3xl">
    <StudyCanvas className="absolute inset-0 -z-10">
      <GrainGradient />
    </StudyCanvas>
    <div className="flex max-w-(--container-sm) flex-col items-center gap-md text-center">
      <h1 className="text-display-md text-balance break-keep [overflow-wrap:anywhere] font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-pretty break-keep [overflow-wrap:anywhere] text-fg">{copy.body}</p>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the bands hold their still (1.2 s in); the grain never moves anyway. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Hero />
    </div>
  ),
};

const Panel = (props: { children: ReactNode }) => (
  <div className="relative h-[20rem] w-full overflow-hidden rounded-xl">
    <StudyCanvas className="absolute inset-0">{props.children}</StudyCanvas>
  </div>
);

/** `shape="ripple"`: rings spreading from below the middle. */
export const Ripple = {
  render: () => (
    <Panel>
      <GrainGradient shape="ripple" colors={["--color-decor-1-soft", "--color-decor-2", "--color-primary"]} steps={5} />
    </Panel>
  ),
};

/** `shape="blob"`: a breathing blob, its strongest color at the heart. */
export const Blob = {
  render: () => (
    <Panel>
      <GrainGradient shape="blob" colors={["--color-surface-subtle", "--color-decor-2-soft", "--color-decor-2", "--color-primary", "--color-primary-hover"]} steps={8} />
    </Panel>
  ),
};

/** `shape="sphere"`: a posterized sphere lit from a light that circles it. */
export const Sphere = {
  render: () => (
    <Panel>
      <GrainGradient shape="sphere" colors={["--color-surface-inverse", "--color-primary-hover", "--color-primary", "--color-decor-2", "--color-decor-1-soft"]} steps={6} softness={0.1} grain={0.8} />
    </Panel>
  ),
};

/** Few hard bands and the most grain: a screen-printed poster. */
export const Posterized = {
  render: () => (
    <Panel>
      <GrainGradient steps={4} softness={0} grain={1} />
    </Panel>
  ),
};

/** Many soft bands and little grain: close to a smooth gradient with a printed texture. */
export const Smooth = {
  render: () => (
    <Panel>
      <GrainGradient steps={16} softness={1} grain={0.25} />
    </Panel>
  ),
};

/** The grain builds up as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <GrainGradient grain={{ bind: "scroll", to: [0.1, 1] }} />
      </Panel>
    </ScrollStudy>
  ),
};
