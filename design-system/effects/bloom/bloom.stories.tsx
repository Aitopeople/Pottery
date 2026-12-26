import type { ReactNode } from "react";
import { EffectStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Tone } from "@/components/ui/effects/tone";
import { Bloom } from "./bloom";

export default {
  title: "Effects/Bloom",
  tags: ["immersive"],
};

const heading = sample({ en: "Light spills from the bright parts", ko: "밝은 곳에서 빛이 번진다" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="halo" heading={heading}>{children}</EffectStudy>;
}

/** The default: a soft glow around the bright ring, threshold 0.1, intensity 1. */
export const Default = {
  render: () => (
    <Stage>
      <Bloom />
    </Stage>
  ),
};

/** `radius` 1: more of the light reaches the broad halo. */
export const Wide = {
  render: () => (
    <Stage>
      <Bloom radius={1} intensity={1.4} />
    </Stage>
  ),
};

/** A low threshold and high intensity: everything bright glows hard. */
export const Strong = {
  render: () => (
    <Stage>
      <Bloom threshold={0.02} intensity={2.5} />
    </Stage>
  ),
};

/** Bloom with `tone` above it: the added light is brought back with ACES instead of clipping. */
export const ToneMapped = {
  render: () => (
    <Stage>
      <Bloom intensity={2} />
      <Tone tonemap="aces" exposure={0.3} />
    </Stage>
  ),
};

/** The glow rises over the canvas's first 2.4 s on screen. */
export const IntroGlow = {
  render: () => (
    <Stage>
      <Bloom intensity={{ bind: "intro", duration: "slow", to: [0, 1.5] }} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Bloom />
      </Stage>
    </div>
  ),
};
