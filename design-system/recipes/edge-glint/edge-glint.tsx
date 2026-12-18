import * as React from "react";
import { useReducedMotionPreference } from "@/lib/motion";

// Mask only the decorative child. Its parent keeps its native hit area, overflow
// and focus outline. No path measurement, animation loop or permanent border.
const css = `
@keyframes pottery-edge-glint {
  0% { translate: -100% 0; opacity: 0; }
  18%, 76% { opacity: 1; }
  100% { translate: 220% 0; opacity: 0; }
}
[data-slot="edge-glint"] { display: none; }
@supports (mask-composite: exclude) {
  @media (forced-colors: none) and (prefers-reduced-motion: no-preference) {
    [data-slot="edge-glint"]:is([data-active], [data-auto]) {
      display: block; position: absolute; inset: 0; border-radius: inherit; overflow: hidden;
      padding: 2px; pointer-events: none; box-sizing: border-box;
      mask: linear-gradient(var(--color-fg) 0 0) content-box, linear-gradient(var(--color-fg) 0 0);
      mask-composite: exclude;
    }
    [data-slot="edge-glint"]::after {
      content: ""; position: absolute; inset: 0 auto 0 0; width: 50%; opacity: 0;
      background: linear-gradient(108deg, transparent 5%, var(--color-info) 42%, var(--color-primary) 58%, transparent 90%);
    }
    [data-slot="edge-glint"][data-active]::after,
    :focus-visible > [data-slot="edge-glint"][data-auto]::after {
      animation: pottery-edge-glint var(--transition-duration-slow) var(--ease-in-out);
    }
    @media (hover: hover) and (pointer: fine) {
      :hover > [data-slot="edge-glint"][data-auto]::after {
        animation: pottery-edge-glint var(--transition-duration-slow) var(--ease-in-out);
      }
    }
  }
}`;

export interface EdgeGlintProps {
  /** Omit for hover and keyboard focus on the direct parent. Set true for one sweep on activation. */
  active?: boolean;
}

/** Place inside a positioned surface. Keep the action, name and focus ring on the parent. */
export function EdgeGlint({ active }: EdgeGlintProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotionPreference(ref);
  return (
    <>
      <style href="pottery-edge-glint" precedence="default">{css}</style>
      <span
        ref={ref}
        aria-hidden="true"
        data-slot="edge-glint"
        data-active={!reduced && active ? "" : undefined}
        data-auto={!reduced && active === undefined ? "" : undefined}
      />
    </>
  );
}
