/**
 * `window.__POTTERY_EFFECTS__`: what verify reads about every mounted canvas, and `loseContext(id)` for its
 * context-loss check. The first canvas creates it; entries are live views (getters), so reading the probe
 * always gives current values.
 */

import type { Tier } from "./peers";

export type CanvasState = "poster" | "compiling" | "live" | "still" | "paused" | "unavailable";

export interface ProbeCanvas {
  id: string;
  state: CanvasState;
  tier: Tier;
  passes: number;
  cost: number;
  renderScale: number;
  pixels: number;
  contexts: number;
  compileMs: number;
  frameMs: number | null;
  /** Last submitted frame, before the layer time offset. Absent on older runtimes. */
  rendered?: { time: number; progress: number; count: number; reduced: boolean } | null;
  /** Separate governor pressure from the shared pixel budget. */
  throttle?: { governor: number; budget: number };
  /** The canvas draws edges (text, dots, lines), which show when it renders below the screen's pixels. Absent on older runtimes. */
  edges?: boolean;
  /**
   * A still's timed draws, in ms, for verify's tier ratio: the canvas's frame (`frame`) beside the baseline pass
   * (`baseline`, a flat gradient with one sin through the same compiler tail, on the same canvas) and that pass
   * over one pixel (`sync`: what the read-back costs by itself), taken in turn, sync, baseline, frame, so the
   * i-th of each were timed together. Null on a live canvas, before the still is timed, and when the baseline
   * pass could not be compiled.
   */
  timing: { frame: number[]; baseline: number[]; sync: number[] } | null;
  idle: boolean;
  /**
   * The canvas responds to the pointer: a layer's GLSL reads `c.pointer`, a layer's cpu step has read
   * `frame.pointer`, or a prop is bound to the pointer, in a configuration its `pointerWhen` names. False for a
   * canvas the pointer cannot change: on a coarse pointer, under reduced motion, or with no such layer. A cpu step
   * is known only once it has run: read this after the first frame (a still: once `frameMs` is set).
   */
  pointer: boolean;
  /**
   * Every layer, depth first: its effect, the tier it renders as and the tier it counts as in the page budget
   * (lower than `tier` for a configuration in the effect's `budgetWhen`).
   */
  layers: ProbeLayer[];
  /** What the compiler says costs more than the layer's tier is meant to. Absent on older runtimes. */
  warnings?: ProbeError[];
  /** Includes texture failures and deliberate poster modes (forced-colors or preview). */
  reason: string | null;
  /** The compile error at the author's line when `reason` is `compile` and it could be located. */
  error: ProbeError | null;
}

export interface ProbeLayer {
  id: string;
  effect: string;
  tier: Tier;
  budget: Tier;
  /** `visible={false}`: not drawn, though another layer may read it as a mask or a shape. */
  visible: boolean;
}

export interface ProbeError {
  layer: string;
  effect: string;
  line: number;
  column: number;
  message: string;
}

export interface PreviewFrame {
  mode: "poster" | "still" | "live";
  time: number;
  progress: number;
}

export interface EffectsProbe {
  /** The embedded editor can sample submitted frames without scheduling its own loop. */
  onDraw?: (canvas: ProbeCanvas) => void;
  preview?(frame: PreviewFrame): void;
  canvases: ProbeCanvas[];
  /** Live WebGL contexts on the page. */
  contexts: number;
  /** `WEBGL_lose_context` on that canvas, for the context-loss check. The runtime restores it after 500 ms. */
  loseContext(id: string): void;
  /** Restore a context `loseContext` took, without waiting. */
  restoreContext(id: string): void;
}

/** A pointer position over the canvas in uv (y up), as `Ctx.pointer` gives it. */
export type StillPoint = readonly [number, number];

/** What `window.__POTTERY_STILL__` may hold (README: Stills and verify). */
export interface StillInput {
  frame?: number;
  progress?: number;
  /**
   * Where the pointer is for this still: one position it has rested at, or a path it has just traced, one point
   * every `stepMs`. Ignored on a coarse pointer and under reduced motion, like the pointer itself.
   */
  pointer?: StillPoint | { path: readonly StillPoint[]; stepMs: number };
}

export interface StillRequest {
  frame: number;
  progress: number;
  /** The pointer's path, oldest point first, and the time between points; null without a pointer. */
  pointer: { path: StillPoint[]; stepMs: number } | null;
}

/** A single position stands for a pointer that has rested there this long: state that eases toward it has arrived. */
export const STILL_POINTER_REST_MS = 1000;
/** The most points of a path a still replays (a pointer trail keeps 16). */
export const STILL_PATH_MAX = 64;

declare global {
  interface Window {
    __POTTERY_EFFECTS__?: EffectsProbe;
    __POTTERY_STILL__?: StillInput;

  }
}

export interface ProbeSource {
  readonly entry: ProbeCanvas;
  preview?(frame: PreviewFrame): void;
  /** 1 while the canvas holds a context. */
  readonly contexts: number;
  loseContext(): void;
  restoreContext(): void;
}

const sources = new Map<string, ProbeSource>();

function probe(): EffectsProbe | null {
  if (typeof window === "undefined") return null;
  if (!window.__POTTERY_EFFECTS__) {
    const p: EffectsProbe = {
      canvases: [],
      preview(frame) {
        for (const s of sources.values()) s.preview?.(frame);
      },
      get contexts() {
        let n = 0;
        for (const s of sources.values()) n += s.contexts;
        return n;
      },
      loseContext(id: string) {
        sources.get(id)?.loseContext();
      },
      restoreContext(id: string) {
        sources.get(id)?.restoreContext();
      },
    };
    window.__POTTERY_EFFECTS__ = p;
  }
  return window.__POTTERY_EFFECTS__;
}

export function registerProbe(source: ProbeSource): () => void {
  const p = probe();
  if (!p) return () => {};
  sources.set(source.entry.id, source);
  p.canvases.push(source.entry);
  if (window.parent !== window) queueMicrotask(() => window.dispatchEvent(new Event("pottery:effects")));
  return () => {
    sources.delete(source.entry.id);
    const i = p.canvases.indexOf(source.entry);
    if (i >= 0) p.canvases.splice(i, 1);
    if (window.parent !== window) queueMicrotask(() => window.dispatchEvent(new Event("pottery:effects")));
  };
}

/** The still verify asked for, read once when a canvas mounts. */
export function stillRequest(): StillRequest | null {
  if (typeof window === "undefined" || !window.__POTTERY_STILL__) return null;
  const s = window.__POTTERY_STILL__;
  return { frame: Number(s.frame) || 0, progress: Number(s.progress) || 0, pointer: stillPointer(s.pointer) };
}

const isPoint = (v: unknown): v is StillPoint => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && Number.isFinite(n));

/** A still's pointer as a path: a single position is one step of a second's rest. Anything malformed is no pointer. */
export function stillPointer(input: StillInput["pointer"]): StillRequest["pointer"] {
  if (isPoint(input)) return { path: [[input[0], input[1]]], stepMs: STILL_POINTER_REST_MS };
  if (!input || typeof input !== "object" || !Array.isArray((input as { path?: unknown }).path)) return null;
  const { path, stepMs } = input as { path: unknown[]; stepMs: unknown };
  const points = path.filter(isPoint).slice(-STILL_PATH_MAX).map((q) => [q[0], q[1]] as StillPoint);
  if (!points.length) return null;
  return { path: points, stepMs: typeof stepMs === "number" && stepMs > 0 ? stepMs : 1000 / 60 };
}
