import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A reveal on a CSS view timeline: no script, no listener, nothing hidden in the element's own style.
 *
 * - The hidden state exists only in the keyframe's `from`, built from the reveal tokens. Where
 *   `animation-timeline` is missing, the timeline is inactive, or the page is printed, the element's own
 *   style shows: visible. Under reduced motion the tokens are `opacity: 1` and `0px`, so the animation is
 *   still attached but changes nothing.
 * - The range ends inside `entry 100%`, the moment the element is fully in the scrollport: an element Tab
 *   scrolls into view is never left half transparent. Tall elements finish after 40% of the scrollport's
 *   height (`min()`); the plain `entry 100%` before it is for engines that reject `min()` there.
 * - The shorthand comes first and `animation-timeline` after it (the shorthand resets the timeline), and
 *   the shorthand's `1ms` duration is for Firefox, which ignores an animation of 0s even on a scroll timeline.
 * - Only `opacity` and `translate` animate, on the compositor. `linear`: the reader's scrolling is the clock.
 */
const CSS = `@keyframes pottery-scroll-reveal { from { opacity: var(--motion-reveal-opacity); translate: 0 var(--motion-offset-reveal); } }
@supports (animation-timeline: view()) {
  [data-slot="scroll-reveal"] {
    animation: pottery-scroll-reveal 1ms linear both;
    animation-timeline: view();
    animation-range: entry 0% entry 100%;
    animation-range: entry 0% entry min(100%, 40svh);
  }
}
@media print { [data-slot="scroll-reveal"] { animation: none; } }`;

type RevealElement = "div" | "section" | "article" | "li" | "figure" | "aside";

export interface ScrollRevealProps extends React.HTMLAttributes<HTMLElement> {
  /** The element to render: a `div` (default), or `section`, `article`, `li`, `figure`, `aside`. */
  as?: RevealElement;
}

/**
 * Fades and lifts its content into place as it scrolls into view, then stays. For blocks below the first
 * screen of a marketing page: a feature card, a testimonial, a figure. The first screen's heading, lead and
 * main action are never wrapped: they are what the page says before anyone scrolls.
 */
export function ScrollReveal({ as: Tag = "div", className, ...props }: ScrollRevealProps) {
  return (
    <>
      {/* React 19 hoists this into <head> once, however many reveals the page renders. */}
      <style href="pottery-scroll-reveal" precedence="default">
        {CSS}
      </style>
      <Tag data-slot="scroll-reveal" className={cn(className)} {...props} />
    </>
  );
}
