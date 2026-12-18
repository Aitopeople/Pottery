import type { ReactNode } from "react";
import { EffectHero, ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { PlasmaVolume } from "./plasma-volume";

export default {
  title: "Effects/Plasma volume",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Power you can see", ko: "눈에 보이는 성능" }),
  body: sample({
    en: "A build pipeline fast enough to feel instant, with every step visible as it runs.",
    ko: "즉시처럼 느껴질 만큼 빠른 빌드 파이프라인. 단계마다 돌아가는 모습이 보인다.",
  }),
};

/**
 * A hero on the page's own background: the volume sits above the middle (`center`) and the copy below it. In
 * the dark theme the sheets glow; in the light theme they are drawn as ink.
 */
const Hero = () => <EffectHero {...copy}><PlasmaVolume /></EffectHero>;

export const Default = { render: () => <Hero /> };

/** Under reduced motion the volume holds its still (1.2 s in) and the pointer does not twist it. */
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

/** `density={1}`: thick, bright sheets that fill the tube. */
export const Dense = {
  render: () => (
    <Panel>
      <PlasmaVolume density={1} center={[0.5, 0.5]} />
    </Panel>
  ),
};

/** `density={0}` and no twist: a few thin filaments drifting toward the viewer. */
export const Filaments = {
  render: () => (
    <Panel>
      <PlasmaVolume density={0} twist={0} center={[0.5, 0.5]} />
    </Panel>
  ),
};

/** The most twist: the sheets corkscrew into the distance. */
export const Corkscrew = {
  render: () => (
    <Panel>
      <PlasmaVolume twist={1} center={[0.5, 0.5]} colors={["--color-primary", "--color-info", "--color-graphic-2"]} />
    </Panel>
  ),
};

/** The twist follows a fine pointer across the canvas; under reduced motion it rests at -0.6. */
export const PointerTwist = {
  render: () => (
    <Panel>
      <PlasmaVolume twist={{ bind: "pointer", axis: "x", to: [-0.6, 0.6] }} center={[0.5, 0.5]} />
    </Panel>
  ),
};

/** The volume thickens as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <PlasmaVolume density={{ bind: "scroll", to: [0.1, 0.9] }} center={[0.5, 0.5]} />
      </Panel>
    </ScrollStudy>
  ),
};
