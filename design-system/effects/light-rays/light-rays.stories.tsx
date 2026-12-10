import type { ReactNode } from "react";
import { EffectCanvas } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { LightRays } from "./light-rays";

export default {
  title: "Effects/Light rays",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Everything in one light", ko: "모든 것을 한 빛 아래에" }),
  body: sample({
    en: "One workspace for specs, reviews and releases, so nothing your team decides gets lost.",
    ko: "명세, 리뷰, 릴리스를 한 작업 공간에. 팀이 정한 것이 하나도 사라지지 않는다.",
  }),
};

/**
 * A hero on the page's own background: the source sits just above the top edge and the shafts fall toward the
 * copy, fading before they reach it. The source leans toward a fine pointer (`follow`).
 */
const Hero = () => (
  <section className="relative isolate flex min-h-[28rem] w-full flex-col items-center justify-end overflow-hidden rounded-xl bg-surface px-lg pt-3xl pb-2xl">
    <EffectCanvas className="absolute inset-0 -z-10">
      <LightRays />
    </EffectCanvas>
    <div className="flex max-w-(--container-sm) flex-col items-center gap-md text-center">
      <h1 className="text-display-md font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-fg">{copy.body}</p>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the shafts hold their still (1.2 s in) and the source stays where `origin` puts it. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Hero />
    </div>
  ),
};

const Panel = (props: { children: ReactNode }) => (
  <div className="relative h-[20rem] w-full overflow-hidden rounded-xl bg-surface">
    <EffectCanvas className="absolute inset-0">{props.children}</EffectCanvas>
  </div>
);

/** From the upper left, a narrow fan: window light across a section. */
export const FromTheSide = {
  render: () => (
    <Panel>
      <LightRays origin={[-0.15, 1.05]} spread={0.25} density={0.7} />
    </Panel>
  ),
};

/** `origin` in the middle and `spread={1}`: a burst all the way round, for a launch or a reveal moment. */
export const Burst = {
  render: () => (
    <Panel>
      <LightRays origin={[0.5, 0.5]} spread={1} density={0.8} intensity={0.8} />
    </Panel>
  ),
};

/** `bloom={1}`: almost additive light, soft and bright, best over a dark section or another generator. */
export const FullBloom = {
  render: () => (
    <Panel>
      <LightRays bloom={1} intensity={1.4} density={0.3} />
    </Panel>
  ),
};

/** `follow={1}`: the source tracks a fine pointer sideways; without one it stays at `origin`. */
export const FollowsPointer = {
  render: () => (
    <Panel>
      <LightRays follow={1} />
    </Panel>
  ),
};

/**
 * `origin` bound to the pointer on both axes. A pointer binding rests at `to[0]` on both axes, so without a
 * pointer (touch, reduced motion, this still) the light comes from the lower left corner.
 */
export const SourceOnPointer = {
  render: () => (
    <Panel>
      <LightRays origin={{ bind: "pointer", axis: "xy", to: [0, 1] }} spread={1} />
    </Panel>
  ),
};

/** The light gets stronger as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <Panel>
      <LightRays intensity={{ bind: "scroll", to: [0.2, 1.6] }} />
    </Panel>
  ),
};
