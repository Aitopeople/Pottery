import type { ReactNode } from "react";
import { EffectStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { PointerStir } from "./pointer-stir";

export default {
  title: "Effects/Pointer stir",
  tags: ["immersive"],
};

const Panel = ({ children }: { children: ReactNode }) => (
  <EffectStudy heading={sample({ en: "Stir the reflection with your pointer", ko: "포인터로 물결 휘젓기" })}>
    {children}
  </EffectStudy>
);

/** The default stir: a 90 px reach, strength 0.6, a slight swirl; a path stops stirring after 0.9 s. The warp sits above the layers it moves. */
export const Default = {
  render: () => (
    <Panel>
      <PointerStir />
    </Panel>
  ),
};

/** Under reduced motion there is no pointer: the reflection stays still. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Panel>
        <PointerStir />
      </Panel>
    </div>
  ),
};

/** A wide, strong stir that turns hard around the path and lingers for 2 s. */
export const Swirling = {
  render: () => (
    <Panel>
      <PointerStir radius={160} strength={1.2} swirl={0.9} life={2000} />
    </Panel>
  ),
};

/** A tight, quick stir: 40 px reach, gone in 0.4 s, like a fingertip. */
export const Fingertip = {
  render: () => (
    <Panel>
      <PointerStir radius={40} strength={0.9} swirl={0} life={400} />
    </Panel>
  ),
};
