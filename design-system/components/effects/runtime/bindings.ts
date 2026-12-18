/**
 * Bindings: a prop that lists a binding in `bindable` may take `{ bind: … }` instead of a value, and the
 * runtime fills it every frame. Share scrollY and scene geometry between the canvas and DOM.
 * Re-read the active scene once per scroll position, including when content above it has moved.
 *
 * Under reduced motion: `time` stops on the still (the clock does that), `intro` is 1, `pointer` and
 * `scroll-velocity` are off (their `to[0]`), `scroll` takes its end value.
 *
 * On a `vec2` prop every binding gives a vec2. `time`, `scroll`, `intro` and `scroll-velocity` have one number
 * and give it to both axes. `pointer` drives the axis it names (`xy`: both) and each axis has its own rest
 * value, the prop's default for that axis: where the pointer does not reach (an axis the binding does not name,
 * no pointer, reduced motion, a still) the prop reads as if it were not bound.
 */

import { DEFAULT_TAU_MS, SETTLED, Smoothed2 } from "./pointer";
import type { Binding, BindingKind, Ease, LayerNode, PropSpec } from "./peers";

export const INTRO_FAST_MS = 1200;
export const INTRO_SLOW_MS = 2400;
/** Ctx.reveal: the intro of the canvas itself, ease-out over the fast duration. */
export const REVEAL_MS = INTRO_FAST_MS;
/** Scroll speed (px/s) that maps to `to[1]` of a `scroll-velocity` binding. */
export const VELOCITY_FULL = 3000;
export const VELOCITY_DECAY_MS = 300;

const KINDS: readonly BindingKind[] = ["time", "pointer", "scroll", "intro", "scroll-velocity"];

export function isBinding(value: unknown): value is Binding {
  return typeof value === "object" && value !== null && KINDS.includes((value as { bind?: BindingKind }).bind as BindingKind);
}

export function ease(name: Ease | undefined, t: number, fallback: Ease = "linear"): number {
  const x = Math.min(1, Math.max(0, t));
  switch (name ?? fallback) {
    case "in":
      return x * x * x;
    case "out":
      return 1 - (1 - x) ** 3;
    case "in-out":
      return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    default:
      return x;
  }
}

export function introDurationMs(d: "fast" | "slow" | number | undefined): number {
  if (d === "slow") return INTRO_SLOW_MS;
  if (typeof d === "number" && d > 0) return d;
  return INTRO_FAST_MS;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A prop's range, when its type has one. */
export function propRange(spec: PropSpec | undefined): readonly [number, number] | undefined {
  return spec && "range" in spec ? spec.range : undefined;
}

/** An enum prop's options. */
export function propOptions(spec: PropSpec | undefined): readonly string[] | undefined {
  return spec && "options" in spec ? spec.options : undefined;
}

// ---------------------------------------------------------------------------------------------------------
// Scroll: one read per frame, shared by every canvas.

interface ScrollRead {
  stamp: number;
  y: number;
  /** px/s, signed, from the last two reads. */
  velocity: number;
}
const scroll: ScrollRead = { stamp: -1, y: 0, velocity: 0 };

/** `scrollY`, read at most once per frame timestamp. */
export function readScroll(now: number): Readonly<ScrollRead> {
  if (now === scroll.stamp) return scroll;
  const y = typeof window === "undefined" ? 0 : window.scrollY;
  const dt = scroll.stamp < 0 ? 0 : now - scroll.stamp;
  scroll.velocity = dt > 0 ? ((y - scroll.y) / dt) * 1000 : 0;
  scroll.y = y;
  scroll.stamp = now;
  return scroll;
}

// ---------------------------------------------------------------------------------------------------------
// Scenes: elements whose progress feeds `scroll` bindings and Ctx.progress. `ScrollScene` registers its root
// by id. A canvas without a scene measures itself. Repeated reads at rest reuse document positions.

export type SceneMode =
  /** A pinned scene: 0 when its top reaches the viewport's top, 1 when its bottom reaches the viewport's bottom. */
  | "pin"
  /** An element passing through: 0 when its top enters at the bottom, 1 when its bottom leaves at the top. */
  | "pass";

interface SceneEntry {
  el: Element;
  mode: SceneMode;
  start: number;
  end: number;
  measured: boolean;
  y?: number;
  top?: number;
  refs: number;
  cleanup: () => void;
}

const scenes = new Map<string, SceneEntry>();
let resizeAttached = false;
const layoutListeners = new Set<(id: string) => void>();

/** Position changes (such as an image loading above a scene) can occur without scroll input. */
export function onSceneLayout(listener: (id: string) => void): () => void {
  layoutListeners.add(listener);
  return () => { layoutListeners.delete(listener); };
}

function onWindowResize(): void {
  for (const s of scenes.values()) measure(s);
}

function measure(s: SceneEntry, y = window.scrollY): void {
  const rect = s.el.getBoundingClientRect();
  const top = rect.top + y;
  s.y = y;
  s.top = top;
  const vh = window.innerHeight;
  if (s.mode === "pin") {
    s.start = top;
    s.end = top + Math.max(1, rect.height - vh);
  } else {
    s.start = top - vh;
    s.end = top + rect.height;
  }
  s.measured = true;
}

/**
 * Register an element as the scene `id`. Returns an unregister function; registering the same id twice
 * keeps the first element (a scene and the canvas inside it both asking).
 */
export function registerScene(id: string, el: Element, mode: SceneMode = "pin"): () => void {
  const existing = scenes.get(id);
  if (existing) {
    existing.refs++;
    return () => release(id);
  }
  if (!resizeAttached && typeof window !== "undefined") {
    window.addEventListener("resize", onWindowResize, { passive: true });
    resizeAttached = true;
  }
  const entry: SceneEntry = { el, mode, start: 0, end: 1, measured: false, refs: 1, cleanup: () => {} };
  const refresh = () => {
    const { start, end } = entry;
    measure(entry);
    if (entry.start !== start || entry.end !== end) for (const listener of layoutListeners) listener(id);
  };
  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && refresh()) : null;
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(refresh) : null;
  io?.observe(el);
  ro?.observe(el);
  if (typeof document !== "undefined" && document.body) ro?.observe(document.body);
  entry.cleanup = () => {
    io?.disconnect();
    ro?.disconnect();
  };
  scenes.set(id, entry);
  if (typeof window !== "undefined") measure(entry);
  return () => release(id);
}

function release(id: string): void {
  const s = scenes.get(id);
  if (!s || --s.refs > 0) return;
  s.cleanup();
  scenes.delete(id);
  if (scenes.size === 0 && resizeAttached) {
    window.removeEventListener("resize", onWindowResize);
    resizeAttached = false;
  }
}

/** For live reads only. sceneProgress remains a pure query at arbitrary scroll positions. */
export function readScene(id: string, y: number): { top: number; progress: number } | null {
  const s = scenes.get(id);
  if (!s) return null;
  if (s.y !== y) measure(s, y);
  return { top: s.top ?? 0, progress: sceneProgress(id, y) ?? 0 };
}

/** A scene's progress at `scrollY`, 0–1; null when no scene has that id. */
export function sceneProgress(id: string, y: number): number | null {
  const s = scenes.get(id);
  if (!s || !s.measured) return null;
  return Math.min(1, Math.max(0, (y - s.start) / Math.max(1, s.end - s.start)));
}

/** Re-measure every scene (fonts loaded, layout shifted). */
export function remeasureScenes(): void {
  for (const s of scenes.values()) measure(s);
}

// ---------------------------------------------------------------------------------------------------------
// Per-canvas binding state.

export interface BindingFrame {
  dtMs: number;
  /** Ctx.time, in s. */
  time: number;
  reduced: boolean;
  /** The pointer's uv over this canvas (y up), or null when there is none or the pointer is coarse. */
  pointer: [number, number] | null;
  /** A still placed the pointer: a pointer binding gives that position's value, with no smoothing toward it. */
  snapPointer?: boolean;
  scrollY: number;
  /** px/s. */
  scrollVelocity: number;
  /** A scene's progress, 0–1. With no id, the canvas's own scene. */
  progress: (scene?: string) => number;
  /** ms since the canvas first showed, by its clock. */
  introElapsedMs: number;
}

export type BoundValue = number | [number, number];

interface Bound {
  layer: string;
  prop: string;
  binding: Binding;
  base: unknown;
  /** The prop is a vec2: the binding gives [x, y]. */
  vec2: boolean;
  range?: readonly [number, number];
  smooth?: Smoothed2;
  velocity?: number;
}

export interface Resolved {
  /** layer id → prop → value, only for bound props. */
  values: Map<string, Record<string, BoundValue>>;
  /** Something is still moving toward its target: keep drawing. */
  settling: boolean;
}

export class BindingSet {
  private bound: Bound[] = [];

  constructor(nodes: LayerNode[] = []) {
    this.reset(nodes);
  }

  /** Read the bindings from a new layer tree, keeping smoothed state for bindings that stay. */
  reset(nodes: LayerNode[]): void {
    const old = new Map(this.bound.map((b) => [`${b.layer}\u0000${b.prop}\u0000${b.binding.bind}`, b]));
    const next: Bound[] = [];
    const walk = (list: LayerNode[]) => {
      for (const n of list) {
        for (const [prop, value] of Object.entries(n.props)) {
          if (!isBinding(value)) continue;
          const schema: PropSpec | undefined = n.effect.props[prop];
          const prev = old.get(`${n.id}\u0000${prop}\u0000${value.bind}`);
          next.push({ layer: n.id, prop, binding: value, base: schema?.default, vec2: schema?.type === "vec2", range: propRange(schema), smooth: prev?.smooth, velocity: prev?.velocity });
        }
        if (n.children) walk(n.children);
      }
    };
    walk(nodes);
    this.bound = next;
  }

  get kinds(): Set<BindingKind> {
    return new Set(this.bound.map((b) => b.binding.bind));
  }

  /** The kinds that change every frame under the current conditions: they set the frame rate. */
  liveKinds(opts: { reduced: boolean; fine: boolean }): Set<BindingKind> {
    const live = new Set<BindingKind>();
    for (const b of this.bound) {
      const k = b.binding.bind;
      if (opts.reduced && k !== "time") continue;
      if (k === "pointer" && !opts.fine) continue;
      live.add(k);
    }
    return live;
  }

  /** Whether any binding uses the scene `id` (or the canvas's own, for `undefined`). */
  get scenes(): (string | undefined)[] {
    return this.bound.flatMap((b) => (b.binding.bind === "scroll" ? [b.binding.scene] : []));
  }

  resolve(f: BindingFrame): Resolved {
    const values = new Map<string, Record<string, BoundValue>>();
    let settling = false;
    for (const b of this.bound) {
      const out = this.value(b, f);
      if (out.settling) settling = true;
      let rec = values.get(b.layer);
      if (!rec) values.set(b.layer, (rec = {}));
      rec[b.prop] = clampValue(out.value, b.range);
    }
    return { values, settling };
  }

  private value(b: Bound, f: BindingFrame): { value: BoundValue; settling: boolean } {
    const out = this.scalarOrPointer(b, f);
    // One number on a vec2 prop goes to both axes (a uniform would otherwise leave y at 0).
    if (b.vec2 && typeof out.value === "number") return { value: [out.value, out.value], settling: out.settling };
    return out;
  }

  private scalarOrPointer(b: Bound, f: BindingFrame): { value: BoundValue; settling: boolean } {
    const bind = b.binding;
    switch (bind.bind) {
      case "time": {
        const speed = bind.speed ?? 1;
        if (Array.isArray(b.base)) return { value: [Number(b.base[0]) + f.time * speed, Number(b.base[1]) + f.time * speed], settling: false };
        return { value: (typeof b.base === "number" ? b.base : 0) + f.time * speed, settling: false };
      }
      case "pointer": {
        const [lo, hi] = bind.to;
        // Where each axis rests, as a position along `to` (0 is to[0]). A number prop rests at to[0]. A vec2
        // prop rests at its default, axis by axis: one `to` cannot name a rest point in two dimensions, and
        // to[0] on both axes is a corner. A flat `to` has nowhere else to go.
        const restAt = (axis: 0 | 1): number => {
          const d = b.vec2 && Array.isArray(b.base) ? Number(b.base[axis]) : NaN;
          return Number.isFinite(d) && hi !== lo ? (d - lo) / (hi - lo) : 0;
        };
        const drivesX = bind.axis !== "y";
        const drivesY = bind.axis !== "x";
        const target = f.reduced ? null : f.pointer;
        // No pointer: ease back to the rest value, so leaving the canvas does not snap. On a vec2 prop an axis
        // the binding does not name stays at rest.
        const tx = target && (drivesX || !b.vec2) ? target[0] : restAt(0);
        const ty = target && (drivesY || !b.vec2) ? target[1] : restAt(1);
        let settling = false;
        if (f.reduced) b.smooth = undefined;
        else {
          if (!b.smooth || f.snapPointer) b.smooth = new Smoothed2(tx, ty);
          settling = b.smooth.step(tx, ty, f.dtMs, bind.smoothing ?? DEFAULT_TAU_MS);
        }
        const x = mix(lo, hi, b.smooth ? b.smooth.x : tx);
        const y = mix(lo, hi, b.smooth ? b.smooth.y : ty);
        if (b.vec2) return { value: [x, y], settling };
        // A number prop takes one axis; `xy` on it reads x.
        return { value: bind.axis === "y" ? y : x, settling };
      }
      case "scroll": {
        const [lo, hi] = bind.to;
        if (f.reduced) return { value: hi, settling: false };
        const [a, z] = bind.from ?? [0, 1];
        const p = f.progress(bind.scene);
        const t = z === a ? (p >= z ? 1 : 0) : (p - a) / (z - a);
        return { value: mix(lo, hi, ease(bind.ease, t)), settling: false };
      }
      case "intro": {
        const [lo, hi] = bind.to;
        if (f.reduced) return { value: hi, settling: false };
        const t = f.introElapsedMs / introDurationMs(bind.duration);
        return { value: mix(lo, hi, ease(bind.ease, t, "out")), settling: t < 1 };
      }
      case "scroll-velocity": {
        const [lo, hi] = bind.to;
        if (f.reduced) {
          b.velocity = 0;
          return { value: lo, settling: false };
        }
        const decay = bind.decay ?? VELOCITY_DECAY_MS;
        const prev = b.velocity ?? 0;
        const decayed = prev * Math.exp(-f.dtMs / Math.max(1, decay));
        const v = Math.max(Math.abs(f.scrollVelocity), decayed);
        b.velocity = v < 1 ? 0 : v;
        return { value: mix(lo, hi, Math.min(1, b.velocity / VELOCITY_FULL)), settling: b.velocity > SETTLED };
      }
    }
  }
}

function clampValue(v: BoundValue, range?: readonly [number, number]): BoundValue {
  if (!range) return v;
  const c = (n: number) => Math.min(range[1], Math.max(range[0], n));
  return Array.isArray(v) ? [c(v[0]), c(v[1])] : c(v);
}

/** Ctx.reveal: 0→1 ease-out over 1.2 s from when the canvas first shows; 1 under reduced motion or a still. */
export function revealValue(introElapsedMs: number, held: boolean): number {
  return held ? 1 : ease("out", introElapsedMs / REVEAL_MS);
}
