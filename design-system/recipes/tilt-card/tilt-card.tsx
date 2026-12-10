import * as React from "react";
import { useReducedMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Only a pointer that hovers and aims finely tilts the card: on touch it stays flat. */
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/**
 * Only the picture turns, at most `--motion-tilt` degrees on each axis: the side under the pointer recedes.
 * The card measures the pointer and holds `--tilt-x` / `--tilt-y` (-1 to 1); `TiltCardMedia` inherits them and
 * is the one element with a transform. The card's frame, its text and its controls stay flat (pottery-motion
 * M4: text and controls do not tilt). Under reduced motion the token is 0, so even a stale value turns nothing.
 * Following the pointer uses `duration-instant`; returning flat when it leaves uses `duration-slow`.
 */
const CSS = `[data-slot="tilt-card"] { --tilt-x: 0; --tilt-y: 0; }
[data-slot="tilt-card-media"] {
  transform: perspective(60rem) rotateX(calc(var(--tilt-y) * var(--motion-tilt) * -1deg)) rotateY(calc(var(--tilt-x) * var(--motion-tilt) * 1deg));
  transition: transform var(--transition-duration-slow) var(--ease-out); }
[data-slot="tilt-card"][data-tilting] [data-slot="tilt-card-media"] { transition-duration: var(--transition-duration-instant); }`;

export type TiltCardProps = React.ComponentProps<"div">;

/**
 * A marketing card whose picture tilts a few degrees toward a mouse or pen: a product shot, a showcase tile.
 * Put the picture in `TiltCardMedia` and the title, caption and any link beside it: the pointer anywhere over
 * the card turns the picture, and nothing else moves. The one place Pottery rotates anything (pottery-motion
 * M4's exception): marketing surfaces only, fine pointer only, off under reduced motion, and never more than
 * `--motion-tilt` degrees.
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

export type TiltCardMediaProps = React.ComponentProps<"div">;

/**
 * The part of a `TiltCard` that tilts: a decorative picture, an illustration, an effect canvas. Not text and
 * not controls: a heading read at an angle and a button that moves under the pointer are what M4 rules out.
 */
export function TiltCardMedia({ className, ...props }: TiltCardMediaProps) {
  return <div data-slot="tilt-card-media" className={cn("overflow-hidden rounded-lg", className)} {...props} />;
}
