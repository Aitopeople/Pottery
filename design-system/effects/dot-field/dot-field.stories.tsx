import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { sample } from "@/lib/sample";
import { DotField } from "./dot-field";

export default {
  title: "Effects/Dot field",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Every request, accounted for", ko: "모든 요청을 빠짐없이" }),
  body: sample({
    en: "Traces, logs and metrics on one grid, so the odd one out stands out.",
    ko: "트레이스, 로그, 지표를 한 격자에. 튀는 하나가 바로 보인다.",
  }),
};

/**
 * A hero on the page's own background: the dots fill the section and part around a fine pointer. Behind the copy
 * an opaque surface follows the actual bounds of the text, even after wrapping or text zoom.
 */
const Hero = () => (
  <section className="relative isolate flex min-h-[28rem] w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-surface px-lg py-2xl">
    <StudyCanvas className="absolute inset-0 -z-10">
      <DotField />
    </StudyCanvas>
    <div className="flex max-w-(--container-sm) flex-col items-center gap-md relative isolate rounded-xl bg-surface px-lg py-xl text-center before:pointer-events-none before:absolute before:-inset-sm before:-z-10 before:rounded-xl before:bg-surface before:blur-lg">
      <h1 className="text-display-md text-balance break-keep [overflow-wrap:anywhere] font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-pretty break-keep [overflow-wrap:anywhere] text-fg">{copy.body}</p>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the wave holds its still and the dots do not move for the pointer. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Hero />
    </div>
  ),
};

const Panel = (props: { children: ReactNode }) => (
  <div className="relative h-[20rem] w-full overflow-hidden rounded-xl bg-surface">
    <StudyCanvas className="absolute inset-0">{props.children}</StudyCanvas>
  </div>
);

/** `spacing={12}`: a fine screen of small dots, like a halftone. */
export const Fine = {
  render: () => (
    <Panel>
      <DotField spacing={12} size={0.16} />
    </Panel>
  ),
};

/** `spacing={44}` and larger dots: a coarse, graphic grid with a wide pointer clearing. */
export const Coarse = {
  render: () => (
    <Panel>
      <DotField spacing={44} size={0.18} falloff={0.45} push={1} />
    </Panel>
  ),
};

/** `wave={1}`: the swell runs strongly through the grid, the dots nearest the crest take the accent. */
export const Breathing = {
  render: () => (
    <Panel>
      <DotField wave={1} speed={0.8} />
    </Panel>
  ),
};

/** Three colors: resting dots in the line color, the wave and the pointer's rim through info to primary. */
export const ThreeColors = {
  render: () => (
    <Panel>
      <DotField colors={["--color-line-strong", "--color-info", "--color-primary"]} wave={0.7} />
    </Panel>
  ),
};

/** The dots grow in as the canvas first shows. */
export const GrowOnIntro = {
  render: () => (
    <Panel>
      <DotField size={{ bind: "intro", duration: "slow", to: [0.04, 0.12] }} />
    </Panel>
  ),
};

/** The wave rises as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <DotField wave={{ bind: "scroll", to: [0, 1] }} />
      </Panel>
    </ScrollStudy>
  ),
};
