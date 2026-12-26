import type { ReactNode } from "react";
import { EffectStudy, ScrollStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Chromatic } from "./chromatic";

export default {
  title: "Effects/Chromatic",
  tags: ["immersive"],
};

const heading = sample({ en: "Red and blue drift apart", ko: "빨강과 파랑이 갈라진다" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lens" heading={heading}>{children}</EffectStudy>;
}

/** The default: fringes that grow toward the edges and vanish at the center. */
export const Default = {
  render: () => (
    <Stage>
      <Chromatic />
    </Stage>
  ),
};

/** The top of the range: wide fringes, a glitch look. */
export const Strong = {
  render: () => (
    <Stage>
      <Chromatic amount={0.03} />
    </Stage>
  ),
};

/** Directional separation has the same magnitude even at the centre. */
export const Directional = {
  render: () => (
    <Stage>
      <Chromatic mode="directional" angle={32} amount={0.014} />
    </Stage>
  ),
};

/** A constant radial distance apart from the very centre. */
export const Uniform = {
  render: () => (
    <Stage>
      <Chromatic falloff={0} amount={0.006} />
    </Stage>
  ),
};

/** Fringes that open while the page scrolls fast and close when it stops. */
export const ScrollVelocity = {
  render: () => (
    <ScrollStudy velocity>
      <Stage>
        <Chromatic amount={{ bind: "scroll-velocity", to: [0.002, 0.03] }} />
      </Stage>
    </ScrollStudy>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Chromatic />
      </Stage>
    </div>
  ),
};
