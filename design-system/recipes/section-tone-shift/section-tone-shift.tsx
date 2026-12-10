import * as React from "react";
import { SceneLayer, ScrollScene } from "@/components/ui/recipes/scroll-scene";
import type { Binding } from "@/lib/effects";

type ScrollBinding = Extract<Binding, { bind: "scroll" }>;

/**
 * The backdrop sticks behind both sections (a sticky viewport-high block that takes no room), so the tone
 * change happens where the reader is looking. Under reduced motion, and in the server's HTML, there is no
 * backdrop: each section paints its own surface.
 */
const STYLES = `[data-tone-backdrop] { position: sticky; top: 0; height: 100svh; margin-bottom: -100svh; overflow: clip; }
[data-tone-section] { position: relative; }
[data-slot="scroll-scene"][data-layout="list"] [data-tone-backdrop] { display: none; }
[data-slot="scroll-scene"][data-layout="list"] [data-tone-section] { background: var(--color-surface); }`;

export interface SectionToneShiftProps extends Omit<React.ComponentProps<"div">, "id" | "children"> {
  /** The scene's id. */
  id: string;
  /** The first section, in the page's color scheme. */
  first: React.ReactNode;
  /** The next section, in `scheme`: its tokens (text, surface, effect colors) are that scheme's. */
  second: React.ReactNode;
  /** The next section's color scheme. Default `dark`. */
  scheme?: "light" | "dark";
  /**
   * An effect behind both sections, given a scroll binding that goes 0→1 across the boundary: bind a mix
   * between the first and the second palette to it. Its text contrast is checked over every frame.
   */
  effect?: (mix: ScrollBinding) => React.ReactNode;
}

/**
 * The progress range (of a passing scene) over which the boundary between the sections moves from 65 % to
 * 35 % of the viewport's height: the tone change, centered on the boundary crossing the middle.
 */
export function toneRange(firstHeight: number, totalHeight: number, viewport: number): [number, number] {
  const span = Math.max(1, totalHeight + viewport);
  const at = (f: number) => Math.min(1, Math.max(0, (firstHeight + (1 - f) * viewport) / span));
  return [at(0.65), at(0.35)];
}

/**
 * Two sections whose background tokens, and an optional effect's palette, interpolate from the first's to
 * the next's as the boundary crosses the viewport. The surface crossfades (opacity) under a sticky backdrop;
 * the next section switches color scheme, so its text tokens are right from the start. Under reduced motion
 * each section shows its own surface with no crossfade.
 */
export function SectionToneShift({ id, first, second, scheme = "dark", effect, className, ...props }: SectionToneShiftProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const [range, setRange] = React.useState<[number, number]>([0.4, 0.6]);
  // Measured on mount and on resize, never in a frame.
  React.useEffect(() => {
    const el = root.current?.querySelector<HTMLElement>('[data-slot="scroll-scene"]');
    const firstEl = el?.querySelector<HTMLElement>('[data-tone-section="first"]');
    if (!el || !firstEl) return;
    const measure = () => {
      const next = toneRange(firstEl.offsetHeight, el.offsetHeight, window.innerHeight);
      setRange((prev) => (prev[0] === next[0] && prev[1] === next[1] ? prev : next));
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  const mix: ScrollBinding = { bind: "scroll", scene: id, from: range, to: [0, 1], ease: "in-out" };
  return (
    <div ref={root} className={className} {...props}>
      <ScrollScene id={id} mode="pass">
        <style href="pottery-section-tone-shift" precedence="default">
          {STYLES}
        </style>
        <div data-tone-backdrop="" aria-hidden="true" className="pointer-events-none">
          <div className="absolute inset-0 bg-surface" />
          <SceneLayer range={range} from={{ opacity: 0 }} to={{ opacity: 1 }} className="absolute inset-0">
            <div data-color-scheme={scheme} className="size-full bg-surface" />
          </SceneLayer>
          {effect?.(mix)}
        </div>
        <div data-tone-section="first">{first}</div>
        <div data-tone-section="second" data-color-scheme={scheme}>
          {second}
        </div>
      </ScrollScene>
    </div>
  );
}
