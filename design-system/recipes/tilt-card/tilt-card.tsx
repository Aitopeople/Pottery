import * as React from "react";
import { useReducedMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Only a pointer that hovers and aims finely tilts the card: on touch it stays flat. */
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/**
 * The card turns as one piece, at most `--motion-tilt` degrees on each axis: the side under the pointer
 * recedes. `--tilt-x` / `--tilt-y` run from -1 to 1. Under reduced motion the token is 0, so even a stale value
 * turns nothing. Following the pointer uses `duration-instant`; returning flat when it leaves uses
 * `duration-slow`. Nothing inside the card has a transform of its own: text and controls are never rotated
 * apart from the card (pottery-motion M4's exception for tilt cards).
 */
const CSS = `[data-slot="tilt-card"] { --tilt-x: 0; --tilt-y: 0;
  transform: perspective(60rem) rotateX(calc(var(--tilt-y) * var(--motion-tilt) * -1deg)) rotateY(calc(var(--tilt-x) * var(--motion-tilt) * 1deg));
  transition: transform var(--transition-duration-slow) var(--ease-out); }
[data-slot="tilt-card"][data-tilting] { transition-duration: var(--transition-duration-instant); }`;

export type TiltCardProps = React.ComponentProps<"div">;

/**
 * A decorative marketing card that tilts a few degrees toward a mouse or pen: a product shot, a showcase
 * tile. The one place Pottery rotates anything (pottery-motion M4's exception): marketing surfaces only, fine
 * pointer only, off under reduced motion, and never more than `--motion-tilt` degrees.
 */
export function TiltCard({ className, ...props }: TiltCardProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPreference(ref);
  React.useEffect(() => {
    const card = ref.current;
    if (!card || reduced || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(FINE_POINTER);
    const lifetime = new AbortController();
    let pointer: AbortController | null = null;

    const flatten = () => {
      delete card.dataset.tilting;
      card.style.removeProperty("--tilt-x");
      card.style.removeProperty("--tilt-y");
    };
    // Listeners exist only while the device has a fine pointer and motion is not reduced; one abort removes them.
    const listen = () => {
      pointer?.abort();
      pointer = null;
      flatten();
      if (!query.matches) return;
      pointer = new AbortController();
      const { signal } = pointer;
      let box: DOMRect | null = null;
      let x = 0;
      let y = 0;
      let frame = 0;
      const write = () => {
        frame = 0;
        card.style.setProperty("--tilt-x", x.toFixed(3));
        card.style.setProperty("--tilt-y", y.toFixed(3));
      };
      // The box is measured as the pointer enters, before the card turns, and reused while it moves.
      card.addEventListener("pointerenter", () => (box = card.getBoundingClientRect()), { signal, passive: true });
      card.addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerType === "touch") return;
          box ??= card.getBoundingClientRect();
          if (!box.width || !box.height) return;
          x = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
          y = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1));
          card.dataset.tilting = "";
          if (!frame) frame = requestAnimationFrame(write);
        },
        { signal, passive: true },
      );
      card.addEventListener(
        "pointerleave",
        () => {
          box = null;
          cancelAnimationFrame(frame);
          frame = 0;
          flatten();
        },
        { signal, passive: true },
      );
      signal.addEventListener("abort", () => cancelAnimationFrame(frame));
    };

    listen();
    query.addEventListener?.("change", listen, { signal: lifetime.signal });
    return () => {
      lifetime.abort();
      pointer?.abort();
      flatten();
    };
  }, [reduced]);

  return (
    <>
      {/* React 19 hoists this into <head> once, however many cards the page renders. */}
      <style href="pottery-tilt-card" precedence="default">
        {CSS}
      </style>
      <div ref={ref} data-slot="tilt-card" className={cn("rounded-xl border border-line bg-surface p-lg shadow-md", className)} {...props} />
    </>
  );
}
