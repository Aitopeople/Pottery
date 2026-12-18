import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { sample } from "@/lib/sample";
import { LineWaves } from "./line-waves";

export default {
  title: "Effects/Line waves",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Signals, not noise", ko: "소음 말고 신호" }),
  body: sample({
    en: "Alerts that arrive once, with the context to act on them.",
    ko: "조치할 맥락과 함께 한 번만 오는 알림.",
  }),
};

/**
 * A hero on the page's own background: the copy at the top, the lines waving across the lower half, where the
 * canvas sits. In the dark theme they glow; in the light theme they are ink.
 */
const Hero = () => (
  <section className="relative isolate flex min-h-[28rem] w-full flex-col items-center overflow-hidden rounded-xl bg-surface px-lg pt-2xl pb-3xl">
    <StudyCanvas className="absolute inset-x-0 bottom-0 -z-10 h-3/5">
      <LineWaves />
    </StudyCanvas>
    <div className="flex max-w-(--container-sm) flex-col items-center gap-md text-center">
      <h1 className="text-display-md text-balance break-keep [overflow-wrap:anywhere] font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-pretty break-keep [overflow-wrap:anywhere] text-fg">{copy.body}</p>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the lines hold their still (1.2 s in) and do not gather toward the pointer. */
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

/** `count={12}` spread over most of the panel: a full cable of lines. */
export const Many = {
  render: () => (
    <Panel>
      <LineWaves count={12} spread={0.7} />
    </Panel>
  ),
};

/** `count={3}`, wide and with a strong glow: a few soft beams. */
export const Few = {
  render: () => (
    <Panel>
      <LineWaves count={3} width={2.5} glow={1.6} spread={0.25} />
    </Panel>
  ),
};

/** `glow={0}`: plain hairlines, no halo, for a quiet technical look. */
export const Hairlines = {
  render: () => (
    <Panel>
      <LineWaves count={9} glow={0} width={1} amplitude={0.35} />
    </Panel>
  ),
};

/** Brand colors instead of the graphic ones. */
export const BrandColors = {
  render: () => (
    <Panel>
      <LineWaves colors={["--color-info", "--color-primary"]} />
    </Panel>
  ),
};

/** The bundle opens from one line as the canvas first shows. */
export const OpenOnIntro = {
  render: () => (
    <Panel>
      <LineWaves spread={{ bind: "intro", duration: "slow", to: [0, 0.35] }} />
    </Panel>
  ),
};

/** The waves grow as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <LineWaves amplitude={{ bind: "scroll", to: [0.1, 1] }} />
      </Panel>
    </ScrollStudy>
  ),
};
