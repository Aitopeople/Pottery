import * as React from "react";
import { cn } from "@/lib/utils";

/** Only a pointer that hovers and aims finely gets the light: on touch the card is static. */
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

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
  React.useEffect(() => {
    const card = ref.current;
    if (!card || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(FINE_POINTER);
    const lifetime = new AbortController();
    let pointer: AbortController | null = null;

    // Listeners exist only while the device has a fine pointer, and go with one abort.
    const listen = () => {
      pointer?.abort();
      pointer = null;
      delete card.dataset.lit;
      if (!query.matches) return;
      pointer = new AbortController();
      const { signal } = pointer;
      let x = 0;
      let y = 0;
      let frame = 0;
      // One style write per frame, however many events arrive. Layout is read in the event, never in the frame.
      const write = () => {
        frame = 0;
        card.style.setProperty("--spotlight-x", `${x}px`);
        card.style.setProperty("--spotlight-y", `${y}px`);
      };
      card.addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerType === "touch") return;
          const box = card.getBoundingClientRect();
          x = event.clientX - box.left;
          y = event.clientY - box.top;
          card.dataset.lit = "";
          if (!frame) frame = requestAnimationFrame(write);
        },
        { signal, passive: true },
      );
      card.addEventListener("pointerleave", () => delete card.dataset.lit, { signal, passive: true });
      signal.addEventListener("abort", () => cancelAnimationFrame(frame));
    };

    listen();
    query.addEventListener?.("change", listen, { signal: lifetime.signal });
    return () => {
      lifetime.abort();
      pointer?.abort();
    };
  }, []);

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
