import type { ReactNode } from "react";
import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import { sample } from "@/lib/sample";
import { Overprint } from "./overprint";

export default {
  title: "Effects/Overprint",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Two inks, three colors", ko: "잉크는 둘, 색은 셋" }),
  body: sample({ en: "The third one appears where the plates meet.", ko: "셋째 색은 두 판이 만난 곳에서 나와요." }),
};

const Poster = ({ children }: { children?: ReactNode }) => (
  <section className="grid min-h-[28rem] w-full overflow-hidden rounded-xl bg-surface md:grid-cols-2">
    <div className="flex flex-col justify-center gap-md p-xl">
      <h1 className="text-display-md font-semibold text-balance break-keep [overflow-wrap:anywhere] text-fg">{copy.title}</h1>
      <p className="text-body-lg text-pretty break-keep [overflow-wrap:anywhere] text-fg">{copy.body}</p>
    </div>
    <div className="relative min-h-[20rem]">
      <StudyCanvas poster="--color-surface" className="absolute inset-0">{children ?? <Overprint />}</StudyCanvas>
    </div>
  </section>
);

export const Default = { render: () => <Poster /> };

/** `second={0}`: only the first ink is on the paper. */
export const FirstPlate = { render: () => <Poster><Overprint second={0} /></Poster> };

/** A 24 px slip: the plates miss each other enough to see. */
export const Misregistered = { render: () => <Poster><Overprint slip={24} /></Poster> };

/** A coarse 18 px screen: a poster read from across the street. */
export const Coarse = { render: () => <Poster><Overprint size={18} /></Poster> };

/** Other inks. */
export const OtherInks = { render: () => <Poster><Overprint colors={["--color-warning", "--color-success"]} /></Poster> };

/** The second drum passes as the page scrolls, and the plates settle into place. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Poster><Overprint second={{ bind: "scroll", to: [0, 1] }} slip={{ bind: "scroll", to: [24, 5] }} /></Poster>
    </ScrollStudy>
  ),
};

/** Reduced motion shows the finished print. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Poster><Overprint second={{ bind: "scroll", to: [0, 1] }} /></Poster>
    </div>
  ),
};
