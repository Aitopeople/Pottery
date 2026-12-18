import type { ReactNode } from "react";
import { EffectStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Vignette } from "./vignette";

export default {
  title: "Effects/Vignette",
  tags: ["immersive"],
};

const heading = sample({ en: "Light falls off toward the corners", ko: "모서리로 갈수록 빛이 줄어든다" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** The default: corners darken toward 40% of the color below. */
export const Default = {
  render: () => (
    <Stage>
      <Vignette />
    </Stage>
  ),
};

/** `fade`: the corners turn transparent, so the panel's own surface shows through. */
export const Fade = {
  render: () => (
    <Stage>
      <Vignette mode="fade" strength={1} />
    </Stage>
  ),
};

/** `tint`: the corners mix toward the page surface token, so the panel melts into the page. */
export const Tint = {
  render: () => (
    <Stage>
      <Vignette mode="tint" strength={0.9} radius={0.5} />
    </Stage>
  ),
};

/** A tighter ellipse around a point left of center, as a spotlight on one side. */
export const OffCenter = {
  render: () => (
    <Stage>
      <Vignette center={[0.3, 0.55]} radius={0.35} softness={0.5} strength={0.8} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Vignette />
      </Stage>
    </div>
  ),
};
