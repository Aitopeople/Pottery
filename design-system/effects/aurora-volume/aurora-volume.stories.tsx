import type { ReactNode } from "react";
import { EffectHero, ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { AuroraVolume } from "./aurora-volume";

export default {
  title: "Effects/Aurora volume",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Launch night starts here", ko: "출시 전야, 여기서 시작" }),
  body: sample({
    en: "Rehearse the release, see who is on call and switch traffic over from one page.",
    ko: "출시 리허설부터 당직 확인, 트래픽 전환까지 한 페이지에서 끝내요.",
  }),
};

/**
 * A hero on the page's own background: the curtains stand above their horizon and the copy sits below it. In the
 * dark theme they glow; in the light theme they are drawn as ink, and the text color is the page's in both.
 */
const Hero = () => <EffectHero {...copy}><AuroraVolume /></EffectHero>;

export const Default = { render: () => <Hero /> };

/** Under reduced motion the curtains hold their still (1.2 s in) and the pointer does not fold them. */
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

/** `folds={1}`: the curtains swing wide and turn back over themselves. */
export const DeepFolds = {
  render: () => (
    <Panel>
      <AuroraVolume folds={1} />
    </Panel>
  ),
};

/** `folds={0}` and no rays: two smooth, nearly straight veils, the calmest look. */
export const SmoothVeils = {
  render: () => (
    <Panel>
      <AuroraVolume folds={0} rays={0} speed={0.25} />
    </Panel>
  ),
};

/** `height={0.2}`: a low band of light that stays close to its hem. */
export const LowBand = {
  render: () => (
    <Panel>
      <AuroraVolume height={0.2} />
    </Panel>
  ),
};

/** More `haze`: the sky below and between the curtains glows with them. */
export const Hazy = {
  render: () => (
    <Panel>
      <AuroraVolume haze={0.7} />
    </Panel>
  ),
};

/** Brand colors instead of the graphic ones: the hem, the middle and the top, in that order. */
export const BrandColors = {
  render: () => (
    <Panel>
      <AuroraVolume colors={["--color-info", "--color-primary", "--color-glow-2"]} />
    </Panel>
  ),
};

/** The light climbs from the hems as the canvas first shows. */
export const RiseOnIntro = {
  render: () => (
    <Panel>
      <AuroraVolume height={{ bind: "intro", duration: "slow", to: [0.1, 0.6] }} />
    </Panel>
  ),
};

/** The curtains fold harder as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <AuroraVolume folds={{ bind: "scroll", to: [0.1, 1] }} />
      </Panel>
    </ScrollStudy>
  ),
};
