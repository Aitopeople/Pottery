import * as React from "react";

/**
 * The motion base every recipe builds on, imported as `@/lib/motion`: whether motion is reduced, whether
 * something that moves on its own should play, the pause control, and spring timings. No npm dependency:
 * recipes that use the Motion library bring it themselves. The contract is design-system/recipes/README.md.
 */

export { PauseToggle, pauseLabels } from "./pause-toggle";
export type { PauseLabels, PauseToggleProps } from "./pause-toggle";

const QUERY = "(prefers-reduced-motion: reduce)";
const REDUCE = '[data-motion="reduce"]';

/**
 * Reduced motion right now, for `el` (or the page when there is none): the system setting, or
 * `data-motion="reduce"` on `el`, an ancestor, `<body>` or `<html>`. The same sources the motion tokens
 * and the effects runtime read. Outside a browser it is true: the server renders the final state.
 */
export function readReducedMotion(el?: Element | null): boolean {
  if (typeof document === "undefined") return true;
  if (typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches) return true;
  const start = el ?? document.body ?? document.documentElement;
  return start.closest(REDUCE) !== null;
}

// One media query listener and one MutationObserver for every hook on the page, made by the first
// subscriber and removed with the last.
const reducedListeners = new Set<() => void>();
let stopReduced: (() => void) | null = null;

function subscribeReduced(listener: () => void): () => void {
  reducedListeners.add(listener);
  if (reducedListeners.size === 1) stopReduced = watchReduced(() => [...reducedListeners].forEach((l) => l()));
  return () => {
    reducedListeners.delete(listener);
    if (reducedListeners.size === 0) {
      stopReduced?.();
      stopReduced = null;
    }
  };
}

function watchReduced(notify: () => void): () => void {
  const mql = typeof window.matchMedia === "function" ? window.matchMedia(QUERY) : null;
  if (mql?.addEventListener) mql.addEventListener("change", notify);
  else mql?.addListener?.(notify);
  const observer = typeof MutationObserver === "function" ? new MutationObserver(notify) : null;
  observer?.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["data-motion"] });
  return () => {
    if (mql?.removeEventListener) mql.removeEventListener("change", notify);
    else mql?.removeListener?.(notify);
    observer?.disconnect();
  };
}

const onServer = () => true;

/**
 * True under `prefers-reduced-motion: reduce`, or when `data-motion="reduce"` is on the element `ref`
 * points to, an ancestor, or `<html>`. Re-renders when either changes. On the server, and in the
 * hydration render, it is true, so the server HTML is the final state and nothing is hidden before the
 * page is interactive.
 */
export function useReducedMotionPreference(ref?: React.RefObject<Element | null>): boolean {
  const read = React.useCallback(() => readReducedMotion(ref?.current), [ref]);
  return React.useSyncExternalStore(subscribeReduced, read, onServer);
}

/**
 * Report CSS pixels on the stationary surface, including when the surface scrolls
 * beneath a stationary pointer. Only the hovered element listens for layout changes.
 * The callback can update decorative styles, never the measured element's geometry.
 */
export function useFinePointerPosition(
  ref: React.RefObject<HTMLElement | null>,
  apply: (element: HTMLElement, point: { x: number; y: number; width: number; height: number } | null) => void,
) {
  const reduced = useReducedMotionPreference(ref);
  const report = React.useRef(apply);
  React.useLayoutEffect(() => { report.current = apply; }, [apply]);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || reduced || typeof window.matchMedia !== "function") return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let events: AbortController | undefined;
    let hover: AbortController | undefined;
    let frame = 0;
    let x = 0, y = 0;
    const clear = () => {
      if (!hover) return;
      hover.abort();
      hover = undefined;
      cancelAnimationFrame(frame);
      frame = 0;
      report.current(el, null);
    };
    const draw = () => {
      frame = 0;
      if (!hover) return;
      const { left, top, width, height } = el.getBoundingClientRect();
      const dx = x - left, dy = y - top;
      if (!width || !height || dx < 0 || dy < 0 || dx > width || dy > height) return clear();
      report.current(el, { x: dx, y: dy, width, height });
    };
    const schedule = () => {
      if (hover && !frame) frame = requestAnimationFrame(draw);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      if (!hover) {
        hover = new AbortController();
        const { signal } = hover;
        window.addEventListener("scroll", schedule, { signal, capture: true, passive: true });
        window.addEventListener("resize", schedule, { signal, passive: true });
        window.addEventListener("blur", clear, { signal });
        if (typeof ResizeObserver !== "undefined") {
          const resize = new ResizeObserver(schedule);
          resize.observe(el);
          signal.addEventListener("abort", () => resize.disconnect());
        }
      }
      schedule();
    };
    const listen = () => {
      events?.abort();
      clear();
      if (!fine.matches) return;
      events = new AbortController();
      const { signal } = events;
      el.addEventListener("pointermove", move, { signal, passive: true });
      el.addEventListener("pointerleave", clear, { signal });
      el.addEventListener("pointercancel", clear, { signal });
    };
    listen();
    fine.addEventListener?.("change", listen);
    return () => {
      fine.removeEventListener?.("change", listen);
      events?.abort();
      clear();
    };
  }, [ref, reduced]);
}

function subscribeVisibility(listener: () => void): () => void {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}
const tabVisible = () => document.visibilityState !== "hidden";
const offServer = () => false;

export interface PlaybackOptions {
  /** The user paused it, with a `<PauseToggle>` the recipe renders. */
  paused?: boolean;
  /** Grows or shrinks the viewport for the in-view test, as IntersectionObserver's `rootMargin`. */
  rootMargin?: string;
}

/**
 * Whether something that moves on its own should run now: the element is in view, the tab is visible,
 * motion is not reduced and the user has not paused it. False on the server and until the element is
 * first seen. Stop the loop when it turns false; the element keeps its last frame.
 */
export function usePlayback(ref: React.RefObject<Element | null>, options: PlaybackOptions = {}): boolean {
  const { paused = false, rootMargin = "0px" } = options;
  const reduced = useReducedMotionPreference(ref);
  const visible = React.useSyncExternalStore(subscribeVisibility, tabVisible, offServer);
  const [inView, setInView] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Without IntersectionObserver nothing can say it is off screen; the other conditions still apply.
    if (typeof IntersectionObserver !== "function") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- a fallback that runs once, for an element that exists only after mount
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (last) setInView(last.isIntersecting);
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);
  return inView && visible && !reduced && !paused;
}

/**
 * Spring timings for recipes that use Motion, in its `transition` shape (`visualDuration` in seconds).
 * `gentle` settles a reveal or a card moving into place; `snappy` answers the pointer (magnet, tilt,
 * a toggle's thumb). Read them through `useSpring`, which makes them instant under reduced motion.
 */
export const spring = {
  gentle: { type: "spring", visualDuration: 0.5, bounce: 0.15 },
  snappy: { type: "spring", visualDuration: 0.25, bounce: 0.1 },
} as const;

export type SpringName = keyof typeof spring;

/** What a spring becomes under reduced motion: the value is set at once. */
export const instant = { duration: 0 } as const;

export type SpringTransition = (typeof spring)[SpringName] | typeof instant;

/** A spring, or `instant` under reduced motion. */
export function springFor(name: SpringName, reduced: boolean): SpringTransition {
  return reduced ? instant : spring[name];
}

/** `springFor` with the reduced-motion preference of `ref`'s element (or the page). */
export function useSpring(name: SpringName, ref?: React.RefObject<Element | null>): SpringTransition {
  return springFor(name, useReducedMotionPreference(ref));
}
