import type { ReactNode } from "react";
import { EffectStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Tone } from "./tone";

export default {
  title: "Effects/Tone",
  tags: ["immersive"],
};

const heading = sample({ en: "Exposure, contrast, saturation", ko: "노출, 대비, 채도" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** A gentle grade: a little brighter, more contrast and more color. */
export const Graded = {
  render: () => (
    <Stage>
      <Tone exposure={0.2} contrast={1.15} saturation={1.25} />
    </Stage>
  ),
};

/** One stop brighter: twice the light, as a camera would. */
export const Exposure = {
  render: () => (
    <Stage>
      <Tone exposure={1} />
    </Stage>
  ),
};

/** Contrast 1.6 around a mid grey: shadows deepen and highlights brighten, hues stay. */
export const Contrast = {
  render: () => (
    <Stage>
      <Tone contrast={1.6} />
    </Stage>
  ),
};

/** Saturation 0: OKLab chroma removed, leaving perceptual lightness only. */
export const Desaturated = {
  render: () => (
    <Stage>
      <Tone saturation={0} />
    </Stage>
  ),
};

/** Two stops over, brought back with the ACES curve instead of clipping. */
export const ToneMapped = {
  render: () => (
    <Stage>
      <Tone exposure={2} tonemap="aces" />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Tone exposure={0.2} contrast={1.15} saturation={1.25} />
      </Stage>
    </div>
  ),
};
