import { ScrollStudy, StudyCanvas } from "@/lib/effects/showcase";
import type { ReactNode } from "react";
import { sample } from "@/lib/sample";
import { MeshGradient } from "./mesh-gradient";

export default {
  title: "Effects/Mesh gradient",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Design that settles into place", ko: "제자리를 찾아가는 디자인" }),
  body: sample({
    en: "Tokens, components and pages that stay consistent while your product grows.",
    ko: "제품이 커져도 일관성을 지키는 토큰, 컴포넌트, 페이지.",
  }),
};

/** A hero: the default palette (the decorative tokens) stays light in the light theme and deep in the dark one, so body text reads on it in both. */
const Hero = () => (
  <section className="relative isolate flex min-h-[28rem] w-full items-center justify-center overflow-hidden rounded-xl px-lg py-3xl">
    <StudyCanvas className="absolute inset-0 -z-10">
      <MeshGradient />
    </StudyCanvas>
    <div className="flex max-w-(--container-sm) flex-col items-center gap-md text-center">
      <h1 className="text-display-md text-balance break-keep [overflow-wrap:anywhere] font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-pretty break-keep [overflow-wrap:anywhere] text-fg">{copy.body}</p>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the canvas shows its still (1.2 s into the drift) and never moves. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Hero />
    </div>
  ),
};

const Panel = (props: { children: ReactNode }) => (
  <div className="relative h-[20rem] w-full overflow-hidden rounded-xl">
    <StudyCanvas className="absolute inset-0">{props.children}</StudyCanvas>
  </div>
);

/** Brand blues at full strength: a vivid panel with nothing on top of it. */
export const Vivid = {
  render: () => (
    <Panel>
      <MeshGradient colors={["--color-primary", "--color-decor-2", "--color-primary-hover", "--color-info", "--color-decor-1-soft", "--color-info"]} count={6} />
    </Panel>
  ),
};

/** Three points, no warp and no swirl: broad, quiet color fields for a section behind a card. */
export const Calm = {
  render: () => (
    <Panel>
      <MeshGradient count={3} distortion={0} swirl={0} speed={0.2} />
    </Panel>
  ),
};

/** The whole swirl range turned up: the rim of the field winds around the middle. */
export const Swirled = {
  render: () => (
    <Panel>
      <MeshGradient colors={["--color-decor-1-soft", "--color-primary", "--color-decor-2", "--color-success"]} count={8} swirl={1} distortion={1} />
    </Panel>
  ),
};

/** The swirl follows the pointer across the canvas (fine pointers only; under reduced motion it rests at 0). */
export const PointerSwirl = {
  render: () => (
    <Panel>
      <MeshGradient swirl={{ bind: "pointer", axis: "x", to: [-0.6, 0.6] }} />
    </Panel>
  ),
};

/** The swirl and the warp build up as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <ScrollStudy>
      <Panel>
        <MeshGradient swirl={{ bind: "scroll", to: [0, 0.9] }} distortion={{ bind: "scroll", to: [0.2, 1] }} />
      </Panel>
    </ScrollStudy>
  ),
};
