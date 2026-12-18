import type { ReactNode } from "react";
import { EffectStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { GradientMap } from "./gradient-map";

export default {
  title: "Effects/Gradient Map",
  tags: ["immersive"],
};

const heading = sample({ en: "One ramp recolors the field", ko: "램프 하나가 필드를 다시 칠한다" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** The default ramp: the inverse surface for shadows, primary for mid tones, its subtle tint for highlights. */
export const Default = {
  render: () => (
    <Stage>
      <GradientMap />
    </Stage>
  ),
};

/** Two stops: a duotone from the inverse surface to a light graphic blue. */
export const Duotone = {
  render: () => (
    <Stage>
      <GradientMap stops={[{ color: "--color-surface-inverse", at: 0 }, { color: "--color-graphic-2", at: 1 }]} />
    </Stage>
  ),
};

/** `stepped` with five stops: posterized bands instead of a smooth ramp. */
export const Stepped = {
  render: () => (
    <Stage>
      <GradientMap stepped stops={[{ color: "--color-surface-inverse", at: 0 }, { color: "--color-primary-hover", at: 0.25 }, { color: "--color-primary", at: 0.5 }, { color: "--color-graphic-2", at: 0.75 }, { color: "--color-primary-subtle", at: 1 }]} />
    </Stage>
  ),
};

/** `low` and `high` close in: the lightness between them spans the whole ramp, so contrast rises. */
export const NarrowRange = {
  render: () => (
    <Stage>
      <GradientMap low={0.35} high={0.75} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <GradientMap />
      </Stage>
    </div>
  ),
};
