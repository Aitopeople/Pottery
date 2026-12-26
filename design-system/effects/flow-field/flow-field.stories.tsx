import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { sample } from "@/lib/sample";
import { FlowField } from "./flow-field";

export default {
  title: "Effects/Flow field",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Ideas that keep moving", ko: "멈추지 않고 흐르는 아이디어" }),
  body: sample({
    en: "Drafts, comments and versions flow into one another, so the work never waits on a handoff.",
    ko: "초안과 댓글과 버전이 서로 흘러들어, 일이 넘겨받기를 기다리며 멈추지 않는다.",
  }),
};

/**
 * A hero: the default palette (the decorative tokens) stays light in the light theme and deep in the dark one,
 * so the copy reads over any fold of the field.
 */
const Hero = () => (
  <section className="relative isolate flex min-h-[28rem] w-full items-center justify-center overflow-hidden rounded-xl px-lg py-3xl">
    <StudyCanvas className="absolute inset-0 -z-10">
      <FlowField />
    </StudyCanvas>
    <div className="flex max-w-(--container-sm) flex-col items-center gap-md text-center">
      <h1 className="text-display-md text-balance break-keep [overflow-wrap:anywhere] font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-pretty break-keep [overflow-wrap:anywhere] text-fg">{copy.body}</p>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the folds hold their still (1.2 s in). */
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

/** `levels={1}`: one level of warping, softer marbling at about two thirds the cost of two; it counts as T1 in the page budget. */
export const OneLevel = {
  render: () => (
    <Panel>
      <FlowField levels={1} warp={1.8} />
    </Panel>
  ),
};

/**
 * Vivid folds under copy: `--color-primary` is too close to the text's color to carry it (3.6:1 in the dark
 * theme), so the copy sits on a scrim of the surface color.
 */
export const VividHero = {
  render: () => (
    <section className="relative isolate flex min-h-[28rem] w-full items-center justify-center overflow-hidden rounded-xl px-lg py-3xl">
      <StudyCanvas className="absolute inset-0 -z-10">
        <FlowField colors={["--color-decor-1-soft", "--color-primary", "--color-decor-2", "--color-primary-hover"]} />
      </StudyCanvas>
      <div className="flex max-w-(--container-sm) flex-col items-center gap-md rounded-lg bg-scrim px-xl py-lg text-center">
        <h1 className="text-display-md font-semibold text-fg">{copy.title}</h1>
        <p className="text-body-lg text-fg">{copy.body}</p>
      </div>
    </section>
  ),
};

/** Deep brand ink: primary and hover over the inverse surface, folded hard. */
export const DeepInk = {
  render: () => (
    <Panel>
      <FlowField colors={["--color-surface-inverse", "--color-primary-hover", "--color-primary", "--color-info"]} warp={2.4} scale={1.2} />
    </Panel>
  ),
};

/** A large `scale` and little warp: fine, calm grain like polished stone. */
export const Marble = {
  render: () => (
    <Panel>
      <FlowField colors={["--color-surface", "--color-surface-muted", "--color-line-strong", "--color-surface-subtle"]} scale={3.2} warp={0.8} speed={0.15} />
    </Panel>
  ),
};

/** The folds tighten as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <FlowField warp={{ bind: "scroll", to: [0.3, 2.6] }} />
      </Panel>
    </ScrollStudy>
  ),
};
