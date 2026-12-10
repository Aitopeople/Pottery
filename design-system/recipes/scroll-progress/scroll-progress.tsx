import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * The bar grows with a CSS scroll timeline: no script, no listener, nothing read in a frame loop. Only
 * `transform` animates. Where `animation-timeline` is missing the bar stays hidden; the page loses nothing,
 * since the browser's own scrollbar says the same thing. `animation-timeline` comes after the `animation`
 * shorthand, which would reset it.
 */
const CSS = `@keyframes pottery-scroll-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
[data-slot="scroll-progress"] { display: none; }
@supports (animation-timeline: scroll()) {
  [data-slot="scroll-progress"] { display: block; transform-origin: 0 50%; animation: pottery-scroll-progress linear both; }
  [data-slot="scroll-progress"][data-scroller="root"] { animation-timeline: scroll(root block); }
  [data-slot="scroll-progress"][data-scroller="nearest"] { animation-timeline: scroll(nearest block); }
}`;

export interface ScrollProgressProps extends Omit<React.ComponentProps<"div">, "children"> {
  /**
   * Whose scroll the bar follows. `root` (default): the page's, and the bar is fixed to the top of the
   * viewport. `nearest`: the closest scrolling ancestor's, and the bar sticks to that container's top.
   */
  scroller?: "root" | "nearest";
}

/**
 * A thin bar across the top that fills as the reader scrolls. Decorative: it repeats what the scrollbar says,
 * so it is hidden from assistive technology. It follows the scroll directly and never moves on its own, so it
 * stays under reduced motion.
 */
export function ScrollProgress({ scroller = "root", className, ...props }: ScrollProgressProps) {
  return (
    <>
      {/* React 19 hoists this into <head> once, however many bars the page renders. */}
      <style href="pottery-scroll-progress" precedence="default">
        {CSS}
      </style>
      <div
        aria-hidden="true"
        data-slot="scroll-progress"
        data-scroller={scroller}
        className={cn("inset-x-0 top-0 z-10 h-[0.25rem] bg-primary", scroller === "root" ? "fixed" : "sticky", className)}
        {...props}
      />
    </>
  );
}
