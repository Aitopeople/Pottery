import type { ReactNode } from "react";
import { EffectStudy } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { ProgressiveBlur } from "./progressive-blur";

export default { title: "Effects/Progressive blur", tags: ["immersive"] };

function Stage({ children }: { children: ReactNode }) {
  return <EffectStudy heading={sample({ en: "One edge falls out of focus", ko: "한쪽만 서서히 흐려지는 풍경" })}>{children}</EffectStudy>;
}

export const Default = { render: () => <Stage><ProgressiveBlur /></Stage> };
export const ReducedMotion = { render: () => <div data-motion="reduce"><Stage><ProgressiveBlur /></Stage></div> };
export const FromRight = { render: () => <Stage><ProgressiveBlur edge="right" extent={0.72} radius={32} /></Stage> };
export const OnIntro = { render: () => <Stage><ProgressiveBlur radius={{ bind: "intro", duration: "slow", to: [24, 0] }} /></Stage> };
