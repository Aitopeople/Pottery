import * as React from "react";
import { onSceneLayout, readScene, readScroll, registerScene } from "@/lib/effects";
import { useReducedMotionPreference } from "@/lib/motion";

/**
 * A scroll scene: a tall section whose stage stays pinned while the page scrolls past it, so scroll
 * progress (0–1) can move layers, select steps and drive effects. The contract is
 * design-system/recipes/README.md (`ScrollScene`).
 *
 * How progress gets around, with one shared root measurement per scroll position:
 * - DOM layers: `SceneLayer` runs a CSS scroll-driven animation on the scene's `view-timeline`
 *   (`--scene-<id>`), on `transform`, `opacity` and `filter` only. Where scroll timelines are missing, the
 *   scene writes one custom property (`--scene-progress`) per frame from the effects runtime's scroll value,
 *   and each layer computes the same values from it in CSS.
 * - Shaders: the scene registers its root with the effects runtime (`registerScene`), which reads `scrollY`
 *   once per frame; `<EffectCanvas scene={id}>` gets it as `Ctx.progress` and `scroll` bindings.
 * - Steps: their centers are measured on resize; each frame compares the scroll position with them.
 *
 * Reduced motion is a layout, not a slower animation: the stage unpins, layers sit at their final state one
 * after another and steps follow as a plain list. The server renders that layout too (the motion base's
 * server snapshot is "reduced"), so the HTML before hydration is the final state.
 */

// ---------------------------------------------------------------------------------------------------------
// The stylesheet: one <style>, hoisted into <head> once however many scenes a page has.

const STYLES = `@layer theme, base, components, utilities;
@keyframes pottery-scene-transform {
  from { transform: translate(var(--from-x), var(--from-y)) scale(var(--from-scale)) rotate(var(--from-rotate)); }
  to { transform: translate(var(--to-x), var(--to-y)) scale(var(--to-scale)) rotate(var(--to-rotate)); }
}
@keyframes pottery-scene-opacity { from { opacity: var(--from-opacity); } to { opacity: var(--to-opacity); } }
@keyframes pottery-scene-filter {
  from { filter: blur(var(--from-blur)) brightness(var(--from-brightness)) saturate(var(--from-saturate)); }
  to { filter: blur(var(--to-blur)) brightness(var(--to-brightness)) saturate(var(--to-saturate)); }
}
@layer components {
  [data-slot="scroll-scene"] { position: relative; }
  [data-slot="scroll-scene"][data-mode="pin"]:not(:has([data-slot="scene-steps"])) { height: var(--scene-length); }
  [data-slot="scene-stage"] { position: sticky; top: 0; height: 100svh; overflow: clip; }
  [data-slot="scene-steps"] { position: relative; z-index: 1; margin-top: -100svh; }
  [data-slot="scene-step"] { display: flex; flex-direction: column; justify-content: center; min-height: 100svh; }
  /* Without scroll timelines, and as the final state: the same values from --scene-progress (1 until written). */
  [data-slot="scene-layer"] {
    --scene-t: clamp(0, (var(--scene-progress, 1) - var(--layer-start)) / var(--layer-span), 1);
  }
  [data-slot="scene-layer"][data-animates~="transform"] {
    transform:
      translate(calc(var(--from-x) + (var(--to-x) - var(--from-x)) * var(--scene-t)), calc(var(--from-y) + (var(--to-y) - var(--from-y)) * var(--scene-t)))
      scale(calc(var(--from-scale) + (var(--to-scale) - var(--from-scale)) * var(--scene-t)))
      rotate(calc(var(--from-rotate) + (var(--to-rotate) - var(--from-rotate)) * var(--scene-t)));
  }
  [data-slot="scene-layer"][data-animates~="opacity"] {
    opacity: calc(var(--from-opacity) + (var(--to-opacity) - var(--from-opacity)) * var(--scene-t));
  }
  [data-slot="scene-layer"][data-animates~="filter"] {
    filter:
      blur(calc(var(--from-blur) + (var(--to-blur) - var(--from-blur)) * var(--scene-t)))
      brightness(calc(var(--from-brightness) + (var(--to-brightness) - var(--from-brightness)) * var(--scene-t)))
      saturate(calc(var(--from-saturate) + (var(--to-saturate) - var(--from-saturate)) * var(--scene-t)));
  }
  @supports (animation-timeline: view()) {
    [data-slot="scroll-scene"] { view-timeline-name: var(--scene-timeline); }
    [data-slot="scroll-scene"][data-layout="scene"] [data-slot="scene-layer"][data-animates] {
      animation-name: var(--layer-animations);
      animation-duration: auto;
      animation-timing-function: linear;
      animation-fill-mode: both;
      animation-timeline: var(--scene-timeline);
      animation-range-start: var(--scene-range) var(--layer-from-pct);
      animation-range-end: var(--scene-range) var(--layer-to-pct);
    }
  }
}
/* Reduced motion, and the server's HTML: a list in the final state. Unlayered, so it wins over utilities
   such as \`absolute\` on a layer. */
[data-slot="scroll-scene"][data-layout="list"] { height: auto; }
[data-slot="scroll-scene"][data-layout="list"] [data-slot="scene-stage"] {
  position: relative; height: auto; min-height: 100svh; overflow: visible;
  display: flex; flex-direction: column; justify-content: center; gap: var(--spacing-lg);
}
[data-slot="scroll-scene"][data-layout="list"] [data-slot="scene-stage"] > [data-slot="scene-layer"] { position: relative; inset: auto; }
[data-slot="scroll-scene"][data-layout="list"] [data-slot="scene-layer"] { animation: none; --scene-t: var(--layer-rest); }
[data-slot="scroll-scene"][data-layout="list"] [data-slot="scene-steps"] { margin-top: 0; }
[data-slot="scroll-scene"][data-layout="list"] [data-slot="scene-step"] { min-height: 0; }`;

/** The stylesheet every scene part needs; React 19 hoists it into <head> once. */
export function SceneStyles() {
  return (
    <style href="pottery-scroll-scene" precedence="default">
      {STYLES}
    </style>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Pure helpers (exported for tests and for the scene recipes).

/** Whether this browser runs CSS scroll-driven animations. Without them the scene writes `--scene-progress`. */
export function supportsScrollTimelines(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("animation-timeline: view()");
}

/** The `view-timeline` name of a scene: `--scene-<id>`, with anything but letters, digits, `-` and `_` dropped. */
export function sceneTimelineName(id: string): string {
  return `--scene-${id.replace(/[^\w-]/g, "-")}`;
}

/**
 * The current step: the last one whose center has crossed the stage's center. `lines[k]` is the scroll
 * position at which step k's center meets the stage's center; before the first one crosses, the first step.
 */
export function currentStepIndex(lines: readonly number[], scrollY: number): number {
  let index = 0;
  for (let k = 0; k < lines.length; k++) if (lines[k]! <= scrollY) index = k;
  return index;
}

/** A length: a number is CSS px, a string is any CSS length (`"-8vh"`, `"calc(var(--motion-parallax) * 20vh)"`). */
export type SceneLength = number | string;

/** One end of a layer's motion. Leave out what does not change; it stays at its identity value. */
export interface SceneLayerState {
  x?: SceneLength;
  y?: SceneLength;
  scale?: number;
  /** Degrees. */
  rotate?: number;
  opacity?: number;
  blur?: SceneLength;
  brightness?: number;
  saturate?: number;
}

const TRANSFORM = ["x", "y", "scale", "rotate"] as const;
const FILTER = ["blur", "brightness", "saturate"] as const;
const IDENTITY: Required<{ [K in keyof SceneLayerState]: string }> = {
  x: "0px",
  y: "0px",
  scale: "1",
  rotate: "0deg",
  opacity: "1",
  blur: "0px",
  brightness: "1",
  saturate: "1",
};

const len = (v: SceneLength) => (typeof v === "number" ? `${v}px` : v);
function cssValue(key: keyof SceneLayerState, v: SceneLength | undefined): string {
  if (v === undefined) return IDENTITY[key];
  if (key === "x" || key === "y" || key === "blur") return len(v);
  if (key === "rotate") return typeof v === "number" ? `${v}deg` : v;
  return String(v);
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
const pct = (n: number) => `${Math.round(n * 10000) / 100}%`;

/**
 * The custom properties and `data-animates` of a layer that moves from `from` to `to` over `range` of the
 * scene's progress. Only the property groups either end names are animated: a layer that only fades is
 * never given a transform.
 */
export function sceneLayerVars(
  range: readonly [number, number],
  from: SceneLayerState,
  to: SceneLayerState,
  rest: "from" | "to" = "to",
): { style: Record<string, string>; animates: string } {
  const [a, b] = [clamp01(Math.min(range[0], range[1])), clamp01(Math.max(range[0], range[1]))];
  const names = (keys: readonly (keyof SceneLayerState)[]) => keys.some((k) => from[k] !== undefined || to[k] !== undefined);
  const groups: string[] = [];
  if (names(TRANSFORM)) groups.push("transform");
  if (names(["opacity"])) groups.push("opacity");
  if (names(FILTER)) groups.push("filter");
  const style: Record<string, string> = {
    "--layer-start": String(a),
    "--layer-span": String(Math.max(b - a, 1e-4)),
    "--layer-from-pct": pct(a),
    "--layer-to-pct": pct(b),
    "--layer-rest": rest === "to" ? "1" : "0",
  };
  if (groups.length) style["--layer-animations"] = groups.map((g) => `pottery-scene-${g}`).join(", ");
  for (const key of Object.keys(IDENTITY) as (keyof SceneLayerState)[]) {
    style[`--from-${key}`] = cssValue(key, from[key]);
    style[`--to-${key}`] = cssValue(key, to[key]);
  }
  return { style, animates: groups.join(" ") };
}

/**
 * The scroll positions at which a scene of `mode` starts and ends, from its document top and height and the
 * viewport's height: the same mapping the effects runtime uses for `Ctx.progress`.
 */
export function sceneSpan(mode: SceneMode, top: number, height: number, viewport: number): { start: number; end: number } {
  if (mode === "pin") return { start: top, end: top + Math.max(1, height - viewport) };
  return { start: top - viewport, end: top + height };
}

// ---------------------------------------------------------------------------------------------------------
// The scene.

export type SceneMode = "pin" | "pass";

export interface SceneContextValue {
  id: string;
  mode: SceneMode;
  /** Reduced motion (and the server's render): the scene is laid out as a list in its final state. */
  reduced: boolean;
  /** Step ids in document order, once mounted. */
  steps: readonly string[];
  /** The current step's index (the last step under reduced motion). */
  stepIndex: number;
  /** The scene progress (0–1) at which each step becomes current. */
  stepProgress: readonly number[];
  /** Scrolls the page to a progress of this scene, for focus handling. */
  scrollToProgress: (progress: number) => void;
}

const SceneContext = React.createContext<SceneContextValue | null>(null);

/** The enclosing scene: its id, layout, steps and `scrollToProgress`. Throws outside a `ScrollScene`. */
export function useScene(): SceneContextValue {
  const ctx = React.useContext(SceneContext);
  if (!ctx) throw new Error("useScene: render this inside a <ScrollScene>");
  return ctx;
}

export interface ScrollSceneProps extends Omit<React.ComponentProps<"div">, "id"> {
  /** Names the scene: `<EffectCanvas scene={id}>` and `scroll` bindings with this `scene` follow it. */
  id: string;
  /**
   * How far the page scrolls through the scene, in `vh` or `svh` (pinned scenes without steps). With
   * `SceneSteps`, the steps decide it.
   */
  length?: string;
  /**
   * `pin` (default): the stage sticks while the scene scrolls; progress runs from the scene's top meeting the
   * viewport's top to its bottom meeting the viewport's bottom. `pass`: nothing sticks; progress runs from
   * the scene entering at the bottom to leaving at the top.
   */
  mode?: SceneMode;
  /** Called when the current step changes, with its id and index. */
  onStep?: (id: string, index: number) => void;
}

/**
 * Wraps a `SceneStage` (and optional `SceneSteps`). Sets `data-step` to the current step, `data-layout`
 * to `scene` or `list` (reduced motion), and registers itself with the effects runtime under `id`.
 * Listens to nothing but a passive `scroll` and `resize`: native scrolling, keyboard and Tab keep working.
 */
export function ScrollScene({ id, length = "200vh", mode = "pin", onStep, className, style, children, onFocus, ...props }: ScrollSceneProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const preference = useReducedMotionPreference(root);
  const [clipped, setClipped] = React.useState(false);
  const reduced = preference || clipped;

  // An oversized pinned stage cannot be scrolled into view. Measure the natural content,
  // not transformed bounds (a stack intentionally starts one viewport below the stage).
  React.useLayoutEffect(() => {
    const el = root.current;
    const stage = el?.querySelector<HTMLElement>('[data-slot="scene-stage"]');
    if (!el || !stage || mode !== "pin" || preference) {
      setClipped(false);
      return;
    }
    const layers = stage.querySelectorAll<HTMLElement>('[data-slot="scene-layer"]');
    const panels = [...el.querySelectorAll<HTMLElement>('[data-slot="scene-step"]')].filter((s) => s.closest('[data-slot="scroll-scene"]') === el);
    const check = () => {
      if (el.dataset.layout !== "scene" || !stage.clientHeight) return;
      const children = Array.from(stage.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
      const normal = children.filter((child) => !["absolute", "fixed"].includes(getComputedStyle(child).position));
      const gap = parseFloat(getComputedStyle(stage).rowGap) || 0;
      const height = normal.reduce((h, child) => h + child.offsetHeight, gap * Math.max(0, normal.length - 1));
      // A wrapper that clips a layer waiting outside it hides that layer on purpose: its own box counts, and the
      // layer is measured by itself below. Any other clipped content is content the reader would lose.
      const clips = (child: HTMLElement) => ["clip", "hidden"].includes(getComputedStyle(child).overflowY) && Array.from(layers).some((layer) => layer !== child && child.contains(layer));
      const exceedsStage = (child: HTMLElement) => (clips(child) ? child.offsetHeight : child.scrollHeight) > stage.clientHeight + 1;
      if (height > stage.clientHeight + 1 || children.some(exceedsStage) || Array.from(layers).some(exceedsStage) || panels.some(exceedsStage)) setClipped(true);
    };
    // Recheck the pinned layout once on a new viewport, never in a scroll handler.
    const retry = () => { if (clipped) setClipped(false); else check(); };
    check();
    const observer = !clipped && typeof ResizeObserver === "function" ? new ResizeObserver(check) : null;
    observer?.observe(stage);
    for (const child of stage.children) observer?.observe(child);
    for (const layer of [...layers, ...panels]) observer?.observe(layer);
    window.addEventListener("resize", retry);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", retry);
    };
  }, [mode, preference, clipped, id]);
  const [steps, setSteps] = React.useState<string[]>([]);
  const [stepProgress, setStepProgress] = React.useState<number[]>([]);
  const [index, setIndex] = React.useState(0);
  const onStepRef = React.useRef(onStep);
  React.useLayoutEffect(() => {
    onStepRef.current = onStep;
  });
  // Step crossings relative to the scene, so moving its root never makes the steps drift.
  const lines = React.useRef<number[]>([]);
  const indexRef = React.useRef(0);

  // The shaders' progress: the effects runtime measures this element and reads scrollY once per frame.
  React.useEffect(() => {
    const el = root.current;
    if (!el) return;
    return registerScene(id, el, mode);
  }, [id, mode]);

  // Steps: measured on mount, on resize and when the scene changes size. Never in the frame loop.
  React.useEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const found = [...el.querySelectorAll<HTMLElement>('[data-slot="scene-step"]')].filter((s) => s.closest('[data-slot="scroll-scene"]') === el);
      const vh = window.innerHeight;
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const span = sceneSpan(mode, top, rect.height, vh);
      lines.current = found.map((s) => {
        const r = s.getBoundingClientRect();
        return r.top - rect.top + r.height / 2 - vh / 2;
      });
      const ids = found.map((s, k) => s.dataset.stepId ?? String(k));
      setSteps((prev) => (same(prev, ids) ? prev : ids));
      const progress = lines.current.map((y) => clamp01((top + y - span.start) / Math.max(1, span.end - span.start)));
      setStepProgress((prev) => (same(prev, progress) ? prev : progress));
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [mode, reduced]);

  // The frame: one passive scroll listener, at most one frame per scroll burst. Reads the runtime's scroll
  // value; writes `--scene-progress` only where CSS has no scroll timelines, and `data-step` on change.
  React.useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    const writeProgress = !supportsScrollTimelines();
    let scheduled = false;
    let handle = 0;
    const frame = (now: number) => {
      scheduled = false;
      const y = readScroll(now).y;
      if (!writeProgress && !lines.current.length) return;
      const scene = readScene(id, y);
      if (!scene) return;
      if (writeProgress) el.style.setProperty("--scene-progress", String(scene.progress));
      if (lines.current.length) {
        const next = currentStepIndex(lines.current, y - scene.top);
        if (next !== indexRef.current) {
          indexRef.current = next;
          setIndex(next);
        }
      }
    };
    const onScroll = () => {
      if (scheduled) return;
      scheduled = true;
      handle = requestAnimationFrame(frame);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    const unsubscribe = onSceneLayout((name) => { if (id === name) onScroll(); });
    onScroll();
    return () => {
      unsubscribe();
      if (scheduled) cancelAnimationFrame(handle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      el.style.removeProperty("--scene-progress");
    };
  }, [id, reduced]);

  const stepIndex = reduced ? Math.max(0, steps.length - 1) : Math.min(index, Math.max(0, steps.length - 1));
  const stepId = steps[stepIndex];

  // onStep for changes the reader made, not for the first render or the reduced layout.
  const announced = React.useRef<string | undefined>(undefined);
  React.useEffect(() => {
    if (stepId === undefined) return;
    if (announced.current !== undefined && announced.current !== stepId && !reduced) onStepRef.current?.(stepId, stepIndex);
    announced.current = stepId;
  }, [stepId, stepIndex, reduced]);

  const scrollToProgress = React.useCallback((progress: number) => {
    if (root.current) scrollToSceneProgress(root.current, progress);
  }, []);

  // Keyboard: a focused element inside a step brings that step to the stage's center, so what the stage
  // shows matches what has focus. Only for keyboard focus (focus-visible): a click never scrolls the page.
  const handleFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    onFocus?.(e);
    if (reduced || !isKeyboardFocus(e.target)) return;
    const step = e.target.closest<HTMLElement>('[data-slot="scene-step"]');
    if (e.target.closest('[data-slot="scroll-scene"]') !== root.current) return;
    // Stage controls (e.g. pause) have no step. Firefox can leave the
    // bottom of a focused control below the viewport on a sticky stage.
    if (!step) {
      if (!e.target.closest('[data-slot="scene-stage"]')) return;
      const box = e.target.getBoundingClientRect();
      if (box.height <= 0 || box.height + 8 > window.innerHeight) return;
      const dy = Math.max(box.bottom - window.innerHeight + 4, Math.min(0, box.top - 4));
      if (dy) window.scrollBy({ top: dy, behavior: "instant" });
      return;
    }
    const k = steps.indexOf(step.dataset.stepId ?? "");
    if (k < 0 || stepProgress[k] === undefined) return;
    const r = step.getBoundingClientRect();
    // The step's center at the stage's center (one px past, so it counts as crossed).
    const focused = e.target.getBoundingClientRect();
    const center = r.top + r.height / 2 - window.innerHeight / 2 + 1;
    // Keep the actual focus ring in view, even before an oversized panel switches to list layout.
    const delta = focused.height > 0 && focused.height + 8 <= window.innerHeight
      ? Math.max(focused.bottom - window.innerHeight + 4, Math.min(center, focused.top - 4))
      : center;
    const top = window.scrollY + delta;
    window.scrollTo({ top: Math.max(0, Math.round(top)), behavior: "instant" });
  };

  const value = React.useMemo<SceneContextValue>(
    () => ({ id, mode, reduced, steps, stepIndex, stepProgress, scrollToProgress }),
    [id, mode, reduced, steps, stepIndex, stepProgress, scrollToProgress],
  );

  const vars = {
    "--scene-length": length,
    "--scene-timeline": sceneTimelineName(id),
    "--scene-range": mode === "pin" ? "contain" : "cover",
  } as React.CSSProperties;

  return (
    <SceneContext.Provider value={value}>
      <SceneStyles />
      <div
        ref={root}
        data-slot="scroll-scene"
        data-scene={id}
        data-mode={mode}
        data-layout={reduced ? "list" : "scene"}
        data-unpinned={preference ? "motion" : clipped ? "overflow" : undefined}
        data-step={stepId}
        className={className}
        style={{ ...vars, ...style }}
        onFocus={handleFocus}
        {...props}
      >
        {children}
      </div>
    </SceneContext.Provider>
  );
}

/**
 * Scrolls the page so the scene `root` (a `[data-slot="scroll-scene"]`) is at `progress`. For focus handling: it
 * measures layout once, in the event, never in a frame.
 */
export function scrollToSceneProgress(root: HTMLElement, progress: number): void {
  const mode: SceneMode = root.dataset.mode === "pass" ? "pass" : "pin";
  const rect = root.getBoundingClientRect();
  const span = sceneSpan(mode, rect.top + window.scrollY, rect.height, window.innerHeight);
  window.scrollTo({ top: Math.round(span.start + clamp01(progress) * (span.end - span.start)), behavior: "instant" });
}

function same<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Focus that came from the keyboard. `:focus-visible` where the engine knows it; otherwise yes. */
export function isKeyboardFocus(el: Element): boolean {
  try {
    return el.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** The pinned part: `position: sticky; top: 0; height: 100svh`. Under reduced motion, a plain section. */
export function SceneStage({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="scene-stage" className={className} {...props} />;
}

type LayerElement = "div" | "span" | "ul" | "li" | "figure";

export interface SceneLayerProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The part of the scene's progress (0–1) over which the layer moves. Default: all of it. */
  range?: readonly [number, number];
  /** The layer's state at the start of `range` (and before it). */
  from?: SceneLayerState;
  /** The layer's state at the end of `range` (and after it). */
  to?: SceneLayerState;
  /**
   * The state the layer rests in when the scene is a list (reduced motion, the server's HTML). Default `to`,
   * the final state; `from` for a layer whose end is not a resting state (a card pushed back behind the
   * next, a track scrolled to its end).
   */
  rest?: "from" | "to";
  /** The element: `div` (default), `span` for inline content, `ul` for a track of items. */
  as?: LayerElement;
  children?: React.ReactNode;
}

/**
 * Moves its children with the scene's progress: `transform` (x, y, scale, rotate), `opacity` and `filter`
 * (blur, brightness, saturate), and nothing else. Decorative motion only: the layer's content is in the
 * document at all times.
 */
export function SceneLayer({ range = [0, 1], from = {}, to = {}, rest = "to", as: As = "div", className, style, ...props }: SceneLayerProps) {
  const { style: vars, animates } = sceneLayerVars(range, from, to, rest);
  const Element = As as "div";
  return <Element data-slot="scene-layer" data-animates={animates || undefined} className={className} style={{ ...(vars as React.CSSProperties), ...style }} {...props} />;
}

/** Step content that scrolls past the pinned stage; its height sets the scene's length. */
export function SceneSteps({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="scene-steps" className={className} {...props} />;
}

export interface SceneStepProps extends Omit<React.ComponentProps<"div">, "id"> {
  /** The step's id: `data-step` on the scene and the first argument of `onStep`. */
  id: string;
}

/** One step. `data-current` marks the current one: the last whose center crossed the stage's center. */
export function SceneStep({ id, className, ...props }: SceneStepProps) {
  const scene = React.useContext(SceneContext);
  const current = scene ? scene.steps[scene.stepIndex] === id : false;
  return <div data-slot="scene-step" data-step-id={id} data-current={current ? "" : undefined} className={className} {...props} />;
}
