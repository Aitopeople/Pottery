import type { ReactNode } from "react";
import { EffectStudy, ScrollStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Halftone } from "./halftone";

export default {
  title: "Effects/Halftone",
  tags: ["immersive"],
};

const heading = sample({ en: "Printed with a dot screen", ko: "망점으로 찍은 인쇄" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** The default: ink dots on paper (the foreground and surface tokens), 8 px cells at 45°. */
export const Default = {
  render: () => (
    <Stage>
      <Halftone />
    </Stage>
  ),
};

/** `color`: dots keep the color below; the panel shows between them. */
export const ColorDots = {
  render: () => (
    <Stage>
      <Halftone mode="color" size={10} />
    </Stage>
  ),
};

/** `cmyk`: four screens at 15°, 75°, 0° and 45°, printed on white. */
export const Cmyk = {
  render: () => (
    <Stage>
      <Halftone mode="cmyk" size={7} />
    </Stage>
  ),
};

/** Large 18 px cells at 15°: a poster screen. */
export const Coarse = {
  render: () => (
    <Stage>
      <Halftone size={18} angle={15} />
    </Stage>
  ),
};

/** Cells shrink from 24 px to 6 px as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Stage>
        <Halftone size={{ bind: "scroll", to: [24, 6] }} />
      </Stage>
    </ScrollStudy>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Halftone />
      </Stage>
    </div>
  ),
};
