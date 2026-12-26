import type { ReactNode } from "react";
import { EffectStudy, ScrollStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Ripple } from "./ripple";

export default {
  title: "Effects/Ripple",
  tags: ["immersive"],
};

const heading = sample({ en: "Waves spread from the center", ko: "가운데에서 물결이 퍼진다" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** The default: gentle waves moving outward from the center. */
export const Default = {
  render: () => (
    <Stage>
      <Ripple />
    </Stage>
  ),
};

/** Fewer, larger waves that reach farther. */
export const Strong = {
  render: () => (
    <Stage>
      <Ripple amplitude={0.035} frequency={6} decay={0.6} />
    </Stage>
  ),
};

/** `follow`: the waves start under the pointer while there is one (a fine pointer only), else at the center. */
export const FollowPointer = {
  render: () => (
    <Stage>
      <Ripple follow amplitude={0.02} />
    </Stage>
  ),
};

/** A ring sent out from the center as the canvas passes through the viewport. */
export const ScrollFront = {
  render: () => (
    <ScrollStudy>
      <Stage>
        <Ripple amplitude={0.03} decay={0.5} reach={{ bind: "scroll", to: [0, 1.6] }} />
      </Stage>
    </ScrollStudy>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Ripple />
      </Stage>
    </div>
  ),
};
