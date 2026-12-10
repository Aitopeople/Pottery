import type { ReactNode } from "react";
import { EffectCanvas } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Metaballs } from "./metaballs";

export default {
  title: "Effects/Metaballs",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Plans that bend with you", ko: "당신에게 맞춰 휘는 요금제" }),
  body: sample({
    en: "Add seats, drop them, merge teams. Billing follows without a ticket.",
    ko: "자리를 늘리고 줄이고 팀을 합치세요. 청구는 문의 없이 따라옵니다.",
  }),
};

/**
 * A split hero: the copy on one side, the blobs in their own panel on the other (below the copy on a phone), so
 * no text sits on the saturated blobs. A fine pointer over the panel is one more blob.
 */
const Hero = () => (
  <section className="grid w-full items-center gap-xl overflow-hidden rounded-xl bg-surface p-xl md:grid-cols-2">
    <div className="flex flex-col gap-md">
      <h1 className="text-display-md font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-fg">{copy.body}</p>
    </div>
    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-surface-subtle">
      <EffectCanvas className="absolute inset-0">
        <Metaballs />
      </EffectCanvas>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the blobs hold their still (1.2 s in) and the pointer does not join in. */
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

/** `gooeyness={1}` with eight larger blobs: they reach for each other from far away and melt into long bridges. */
export const Gooey = {
  render: () => (
    <Panel>
      <Metaballs gooeyness={1} count={8} size={0.16} />
    </Panel>
  ),
};

/** `gooeyness={0}`, the same blobs: firm drops that only join when they nearly overlap. */
export const Firm = {
  render: () => (
    <Panel>
      <Metaballs gooeyness={0} count={8} size={0.16} />
    </Panel>
  ),
};

/** `count={3}` and larger: a few big, slow blobs. */
export const FewLarge = {
  render: () => (
    <Panel>
      <Metaballs count={3} size={0.2} speed={0.25} />
    </Panel>
  ),
};

/** One color: a single material, the shape alone carries the motion. */
export const OneColor = {
  render: () => (
    <Panel>
      <Metaballs colors={["--color-graphic-1"]} count={8} />
    </Panel>
  ),
};

/** The blobs swell from drops as the canvas first shows. */
export const GrowOnIntro = {
  render: () => (
    <Panel>
      <Metaballs size={{ bind: "intro", duration: "slow", to: [0.04, 0.1] }} />
    </Panel>
  ),
};

/** The blobs grow gooier as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <Panel>
      <Metaballs count={8} size={0.16} gooeyness={{ bind: "scroll", to: [0, 1] }} />
    </Panel>
  ),
};
