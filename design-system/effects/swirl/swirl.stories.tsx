import type { ReactNode } from "react";
import { EffectStudy, ScrollStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Swirl } from "./swirl";

export default {
  title: "Effects/Swirl",
  tags: ["immersive"],
};

const heading = sample({ en: "Stirred around the center", ko: "가운데를 중심으로 휘저었다" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** The default: a turn of 1.5 radians at the center, falling to none at 0.6 of the short side. */
export const Default = {
  render: () => (
    <Stage>
      <Swirl />
    </Stage>
  ),
};

/** `polar`: the field wrapped around the center, mirrored once so it meets itself without a seam. */
export const Polar = {
  render: () => (
    <Stage>
      <Swirl mode="polar" radius={0.7} amount={2} />
    </Stage>
  ),
};

/** A stronger turn over the whole canvas, the other way. */
export const Wide = {
  render: () => (
    <Stage>
      <Swirl amount={-4} radius={1.2} />
    </Stage>
  ),
};

/** `amount` bound to time: the swirl keeps winding up, slowly. */
export const Spinning = {
  render: () => (
    <Stage>
      <Swirl amount={{ bind: "time", speed: 0.4 }} />
    </Stage>
  ),
};

/** The twist builds as the canvas passes through the viewport. */
export const ScrollTwist = {
  render: () => (
    <ScrollStudy>
      <Stage>
        <Swirl amount={{ bind: "scroll", to: [0, 4] }} />
      </Stage>
    </ScrollStudy>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Swirl />
      </Stage>
    </div>
  ),
};
