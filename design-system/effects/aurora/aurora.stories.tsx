import type { ReactNode } from "react";
import { EffectCanvas } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Aurora } from "./aurora";

export default {
  title: "Effects/Aurora",
  tags: ["immersive"],
};

const copy = {
  title: sample({ en: "Ship after dark", ko: "밤에도 배포는 계속된다" }),
  body: sample({
    en: "Release notes, previews and rollbacks that keep working while your team sleeps.",
    ko: "팀이 잠든 사이에도 돌아가는 릴리스 노트, 미리보기, 롤백.",
  }),
};

/**
 * A hero on the page's own background: the curtains hang across the top and the copy sits below their hems.
 * In the dark theme they glow; in the light theme they are ink veils, and the text color is the page's in both.
 */
const Hero = () => (
  <section className="relative isolate flex min-h-[28rem] w-full flex-col items-center justify-end overflow-hidden rounded-xl bg-surface px-lg pt-3xl pb-2xl">
    <EffectCanvas className="absolute inset-0 -z-10">
      <Aurora />
    </EffectCanvas>
    <div className="flex max-w-(--container-sm) flex-col items-center gap-md text-center">
      <h1 className="text-display-md font-semibold text-fg">{copy.title}</h1>
      <p className="text-body-lg text-fg">{copy.body}</p>
    </div>
  </section>
);

export const Default = { render: () => <Hero /> };

/** Under reduced motion the curtains hold their still (1.2 s in) and the pointer does not lift them. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Hero />
    </div>
  ),
};

const Panel = (props: { children: ReactNode }) => (
  <div className="relative h-[20rem] w-full overflow-hidden rounded-xl bg-surface">
    <EffectCanvas className="absolute inset-0">{props.children}</EffectCanvas>
  </div>
);

/** `height={1}` and the most amplitude: curtains that fill the panel and swing widely. */
export const Towering = {
  render: () => (
    <Panel>
      <Aurora height={1} amplitude={1} />
    </Panel>
  ),
};

/** Little amplitude and the softest hems: a faint, still glow behind a section title. */
export const Calm = {
  render: () => (
    <Panel>
      <Aurora amplitude={0.15} softness={1} speed={0.25} />
    </Panel>
  ),
};

/** `softness={0}`: hard hems with sharp lower edges, closer to a real aurora's corona. */
export const SharpHems = {
  render: () => (
    <Panel>
      <Aurora softness={0} />
    </Panel>
  ),
};

/** Brand colors instead of the graphic ones: blue to sky to green, last color at the top. */
export const BrandColors = {
  render: () => (
    <Panel>
      <Aurora colors={["--color-primary", "--color-info", "--color-graphic-2", "--color-graphic-3"]} />
    </Panel>
  ),
};

/** The curtains rise as the canvas first shows. */
export const RiseOnIntro = {
  render: () => (
    <Panel>
      <Aurora height={{ bind: "intro", duration: "slow", to: [0.1, 0.7] }} />
    </Panel>
  ),
};

/** The curtains swing harder as the canvas passes through the viewport. */
export const ScrollBound = {
  render: () => (
    <Panel>
      <Aurora amplitude={{ bind: "scroll", to: [0.1, 1] }} />
    </Panel>
  ),
};
