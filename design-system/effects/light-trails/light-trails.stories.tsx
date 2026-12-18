import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { sample } from "@/lib/sample";
import { LightTrails } from "./light-trails";

export default { title: "Effects/Light trails", tags: ["immersive"] };

function Stage({ children }: { children: ReactNode }) {
  return (
    <section className="relative isolate flex w-full flex-col items-center gap-md overflow-hidden rounded-xl bg-surface pt-2xl text-center">
      <h1 className="px-lg text-display-md text-balance break-keep [overflow-wrap:anywhere] font-semibold text-fg">{sample({ en: "In transit", ko: "지금 이동 중" })}</h1>
      <p className="px-lg text-body-lg text-pretty break-keep [overflow-wrap:anywhere] text-fg">{sample({ en: "See how a message crosses the network.", ko: "메시지가 네트워크를 통과하는 과정을 살펴보세요." })}</p>
      <div className="relative h-[18rem] w-full">
        <StudyCanvas className="absolute inset-0">{children}</StudyCanvas>
      </div>
    </section>
  );
}

export const Default = { render: () => <Stage><LightTrails /></Stage> };
export const ReducedMotion = { render: () => <div data-motion="reduce"><Stage><LightTrails /></Stage></div> };
export const Still = { render: () => <Stage><LightTrails speed={0} progress={0.3} count={7} width={2} /></Stage> };
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Stage><LightTrails speed={0} progress={{ bind: "scroll", to: [0, 1] }} /></Stage>
    </ScrollStudy>
  ),
};
