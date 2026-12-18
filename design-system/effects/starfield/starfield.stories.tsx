import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { sample } from "@/lib/sample";
import { Starfield } from "./starfield";

export default {
  title: "Effects/Starfield",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Your data, light-years ahead", ko: "몇 광년 앞선 데이터" }),
  body: sample({
    en: "Query billions of rows in the time it takes to read this sentence.",
    ko: "이 문장을 읽는 동안 수십억 행을 조회하세요.",
  }),
};

/**
 * A hero on the page's own background: stars drift behind the copy. In the dark theme they are light; in the light
 * theme they are fine ink specks. They shift with the canvas's pass through the viewport, nearer layers further.
 */
const Hero = () => (
  <section className="relative isolate flex min-h-[28rem] w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-surface px-lg py-2xl">
    <StudyCanvas className="absolute inset-0 -z-10">
      <Starfield size={1.65} density={0.67} />
    </StudyCanvas>
    <div className="flex max-w-(--container-sm) flex-col items-center gap-md relative isolate rounded-xl bg-surface px-lg py-md text-center before:pointer-events-none before:absolute before:-inset-sm before:-z-10 before:rounded-xl before:bg-surface before:blur-lg">
      <h1 className="text-display-md text-balance break-keep [overflow-wrap:anywhere] font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-pretty break-keep [overflow-wrap:anywhere] text-fg">{copy.body}</p>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the stars hold their still: no drift, no twinkle, no parallax. */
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

/** `density={1}` and larger stars: a crowded sky, like the band of a galaxy. */
export const Dense = {
  render: () => (
    <Panel>
      <Starfield density={1} size={1.4} />
    </Panel>
  ),
};

/** `size={3}`: the largest stars, each with a soft halo that fades out before its neighbours' cells end. */
export const Large = {
  render: () => (
    <Panel>
      <Starfield size={3} density={0.6} twinkle={0.3} />
    </Panel>
  ),
};

/** `depth={1}`: one layer of stars, no parallax, the cheapest. */
export const OneLayer = {
  render: () => (
    <Panel>
      <Starfield depth={1} density={0.7} />
    </Panel>
  ),
};

/** `warp={1}`: every star in every layer stretched into a streak behind its motion, the nearer the longer. */
export const Warp = {
  render: () => (
    <Panel>
      <Starfield warp={1} speed={1} />
    </Panel>
  ),
};

/** The field rushes while the page scrolls fast and settles when it stops. */
export const ScrollRush = {
  render: () => (
    <ScrollStudy velocity>
      <Panel>
        <Starfield warp={{ bind: "scroll-velocity", to: [0, 1] }} />
      </Panel>
    </ScrollStudy>
  ),
};

/** Stars appear as the canvas first shows. */
export const FillOnIntro = {
  render: () => (
    <Panel>
      <Starfield density={{ bind: "intro", duration: "slow", to: [0.05, 0.45] }} />
    </Panel>
  ),
};

/** `parallax={1}`: the layers part strongly as the canvas passes through the viewport. */
export const DeepParallax = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <Starfield parallax={1} speed={0} twinkle={0} />
      </Panel>
    </ScrollStudy>
  ),
};
