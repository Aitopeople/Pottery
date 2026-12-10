import type { ReactNode } from "react";
import { EffectCanvas } from "@/lib/effects";
import { sample } from "@/lib/sample";
import { Silk } from "./silk";

export default {
  title: "Effects/Silk",
  tags: ["immersive"],
};

/**
 * A hero: the silk fills the section behind its heading. The folds' highlights are the brightest part of the
 * page in the dark theme, so a scrim of the page's surface color rises behind the copy; without it the text
 * measured 2.3:1 over a highlight.
 */
const Hero = ({ children }: { children: ReactNode }) => (
  <section className="relative isolate flex min-h-svh w-full flex-col justify-end gap-sm overflow-hidden rounded-lg bg-surface p-xl">
    <EffectCanvas className="absolute inset-0 -z-10">{children}</EffectCanvas>
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-surface via-surface/70 to-transparent" />
    <h1 className="text-display-md text-fg">{sample({ en: "Made to be touched", ko: "손끝에 닿는 결" })}</h1>
    <p className="text-body-lg text-fg">
      {sample({ en: "A sheet of satin, folding slowly under a studio light.", ko: "스튜디오 조명 아래 천천히 접히는 새틴 한 장." })}
    </p>
  </section>
);

/** The defaults: two dyes from the primary and info colors, folds on a diagonal, light from the upper left. */
export const Default = { render: () => <Hero><Silk /></Hero> };

/** Under reduced motion the cloth holds its still frame. */
export const ReducedMotion = {
  render: () => (
    <div data-motion="reduce">
      <Hero>
        <Silk />
      </Hero>
    </div>
  ),
};

/** `detail={8}` and a larger scale: finer, crushed folds, like charmeuse. */
export const Crushed = { render: () => <Hero><Silk detail={8} scale={1.6} /></Hero> };

/** `detail={2}`: a few broad, calm swells. */
export const Calm = { render: () => <Hero><Silk detail={2} scale={0.8} speed={0.15} /></Hero> };

/** The light follows the pointer across the cloth (on a fine pointer; elsewhere it rests upper left). */
export const PointerLight = {
  render: () => (
    <Hero>
      <Silk light={{ bind: "pointer", axis: "x", to: [-0.8, 0.8] }} sheen={0.8} />
    </Hero>
  ),
};

/** One dye: a single token color, the cloth reads as one material. */
export const OneColor = { render: () => <Hero><Silk colors={["--color-graphic-3"]} /></Hero> };
