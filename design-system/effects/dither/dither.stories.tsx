import type { ReactNode } from "react";
import { EffectStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Dither } from "./dither";

export default {
  title: "Effects/Dither",
  tags: ["immersive"],
};

const heading = sample({ en: "Ordered dither, token palette", ko: "순서 디더, 토큰 팔레트" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** The default: a 4×4 Bayer matrix over three token colors, 2-device-pixel cells. */
export const Default = {
  render: () => (
    <Stage>
      <Dither />
    </Stage>
  ),
};

/** Two colors, the classic one-bit look. */
export const TwoTone = {
  render: () => (
    <Stage>
      <Dither colors={["--color-surface-inverse", "--color-graphic-2"]} />
    </Stage>
  ),
};

/** The 2×2 matrix: coarser, more visible pattern. */
export const Bayer2 = {
  render: () => (
    <Stage>
      <Dither matrix="2" pixel={3} />
    </Stage>
  ),
};

/** The 8×8 matrix: finer steps between the colors. */
export const Bayer8 = {
  render: () => (
    <Stage>
      <Dither matrix="8" />
    </Stage>
  ),
};

/** Cells of 6 device pixels: a chunky, low-resolution look. */
export const BigPixels = {
  render: () => (
    <Stage>
      <Dither pixel={6} contrast={1.3} />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Dither />
      </Stage>
    </div>
  ),
};
