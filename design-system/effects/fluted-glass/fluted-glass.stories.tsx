import type { ReactNode } from "react";
import { EffectStudy, ScrollStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { FlutedGlass } from "./fluted-glass";

export default {
  title: "Effects/Fluted glass",
  tags: ["immersive"],
};

const heading = sample({ en: "Light through reeded glass", ko: "골 유리를 지나는 빛" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** The default: vertical flutes 36 px wide, refraction 0.5, a little dispersion and a soft highlight. */
export const Default = {
  render: () => (
    <Stage>
      <FlutedGlass />
    </Stage>
  ),
};

/** Under reduced motion the field below stops on its still; the glass does not move on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <FlutedGlass />
      </Stage>
    </div>
  ),
};

/** `angle={90}` and 18 px flutes: fine horizontal reeds. */
export const Horizontal = {
  render: () => (
    <Stage>
      <FlutedGlass angle={90} size={18} />
    </Stage>
  ),
};

/** Wide flutes with strong refraction and dispersion: the colors split at each flute's edge. */
export const Strong = {
  render: () => (
    <Stage>
      <FlutedGlass size={80} refraction={1.4} dispersion={0.35} highlight={0.6} />
    </Stage>
  ),
};

/** The glass clears as the canvas passes through the viewport: `refraction` bound to scroll, down to 0. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Stage>
        <FlutedGlass refraction={{ bind: "scroll", to: [1, 0] }} />
      </Stage>
    </ScrollStudy>
  ),
};
