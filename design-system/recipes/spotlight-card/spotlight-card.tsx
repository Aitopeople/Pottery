import * as React from "react";
import { useFinePointerPosition } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Two decorative layers under the content (`z-index: -1` inside the card's own stacking context, so the
 * light never sits on top of text): a soft glow over the surface and a lit band on the border, both radial
 * gradients centred on `--spotlight-x` / `--spotlight-y`. The border band is the same gradient masked down to
 * a 1px ring. Colours are tokens mixed with transparency, so they follow light and dark.
 *
 * Keyboard focus inside the card lights the border from its centre, so focus is not a lesser state than hover.
 */
const CSS = `[data-slot="spotlight-card"] { --spotlight-x: 50%; --spotlight-y: 50%; }
[data-slot="spotlight-glow"], [data-slot="spotlight-ring"] { position: absolute; inset: -1px; z-index: -1; border-radius: inherit; pointer-events: none; opacity: 0;
  transition: opacity var(--transition-duration-normal) var(--ease-out); }
[data-slot="spotlight-glow"] { background: radial-gradient(20rem circle at var(--spotlight-x) var(--spotlight-y), color-mix(in oklab, var(--color-primary) 10%, transparent), transparent 70%); }
[data-slot="spotlight-ring"] { padding: 1px; background: radial-gradient(14rem circle at var(--spotlight-x) var(--spotlight-y), var(--color-primary), transparent 70%);
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; }
[data-slot="spotlight-card"][data-lit] > [data-slot="spotlight-glow"], [data-slot="spotlight-card"][data-lit] > [data-slot="spotlight-ring"],
[data-slot="spotlight-card"]:has(:focus-visible) > [data-slot="spotlight-ring"] { opacity: 1; }`;

export type SpotlightCardProps = React.ComponentProps<"div">;

/**
 * A card with a soft light that follows a mouse or pen across it and lights its border. For marketing feature
 * grids and pricing cards. On touch screens, and wherever the pointer cannot hover, it is a plain card.
 * The light is decoration: it carries no information and is hidden from assistive technology.
 */
export function SpotlightCard({ className, children, ...props }: SpotlightCardProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  useFinePointerPosition(ref, (card, point) => {
    if (!point) {
      delete card.dataset.lit;
      card.style.removeProperty("--spotlight-x");
      card.style.removeProperty("--spotlight-y");
      return;
    }
    card.dataset.lit = "";
    card.style.setProperty("--spotlight-x", `${point.x}px`);
    card.style.setProperty("--spotlight-y", `${point.y}px`);
  });

  return (
    <div ref={ref} data-slot="spotlight-card" className={cn("relative isolate rounded-lg border border-line bg-surface p-lg", className)} {...props}>
      {/* React 19 hoists this into <head> once, however many cards the page renders. */}
      <style href="pottery-spotlight-card" precedence="default">
        {CSS}
      </style>
      <span aria-hidden="true" data-slot="spotlight-glow" />
      <span aria-hidden="true" data-slot="spotlight-ring" />
      {children}
    </div>
  );
}
