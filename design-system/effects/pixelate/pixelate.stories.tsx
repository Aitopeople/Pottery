import type { ReactNode } from "react";
import { defineEffect, layer } from "@/lib/effects";
import { EffectStudy, ScrollStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Pixelate } from "./pixelate";

export default {
  title: "Effects/Pixelate",
  tags: ["immersive"],
};

// A warp above the gather, for the UnderSwirl story: it has to sample the gather's output, a pass of its own.
const swirlAbove = defineEffect({
  name: "pixelate-story-swirl",
  kind: "warp",
  tier: "T1",
  description: { en: "A swirl for the pixelate stories", ko: "픽셀화 스토리용 스월" },
  uses: ["coord.aspect", "coord.rotate2"],
  glsl: /* glsl */ `
vec2 effect(Ctx c, vec2 uv) {
  vec2 d = coord_aspect(uv, c.aspect);
  float f = 1.0 - clamp(length(d) / 0.6, 0.0, 1.0);
  return coord_aspectInverse(coord_rotate2(d, 2.0 * f * f), c.aspect);
}
`,
});
const SwirlAbove = layer(swirlAbove);

const heading = sample({ en: "Big pixels", ko: "큰 픽셀" });

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy source="lake" heading={heading}>{children}</EffectStudy>;
}

/** The default: 12 px square cells, centered on the canvas. */
export const Default = {
  render: () => (
    <Stage>
      <Pixelate />
    </Stage>
  ),
};

/** `circle` with a gap: round dots like an LED wall, the panel between them. */
export const Circles = {
  render: () => (
    <Stage>
      <Pixelate shape="circle" size={14} gap={0.15} />
    </Stage>
  ),
};

/** Cells shrink from 40 px to sharp as the canvas passes through the viewport. */
export const ScrollResolve = {
  render: () => (
    <ScrollStudy>
      <Stage>
        <Pixelate size={{ bind: "scroll", to: [40, 1] }} />
      </Stage>
    </ScrollStudy>
  ),
};

/** A swirl above the pixelation: it twists the pixels, at the cost of a third pass (README rule 3). */
export const UnderSwirl = {
  render: () => (
    <Stage>
      <Pixelate size={16} />
      <SwirlAbove />
    </Stage>
  ),
};

/** Under reduced motion the canvas shows its still and never moves on its own. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Stage>
        <Pixelate />
      </Stage>
    </div>
  ),
};
