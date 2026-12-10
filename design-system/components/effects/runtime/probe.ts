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
  idle: boolean;
  /** Why the canvas is `unavailable`: `no-webgl2`, `no-context`, `context-lost`, `compile`, `out-of-memory`; null otherwise. */
  reason: string | null;
  /** The compile error at the author's line when `reason` is `compile` and it could be located. */
  error: ProbeError | null;
}

export interface ProbeError {
  layer: string;
  effect: string;
  line: number;
  column: number;
  message: string;
}

export interface EffectsProbe {
  canvases: ProbeCanvas[];
  /** Live WebGL contexts on the page. */
  contexts: number;
  /** `WEBGL_lose_context` on that canvas, for the context-loss check. The runtime restores it after 500 ms. */
  loseContext(id: string): void;
  /** Restore a context `loseContext` took, without waiting. */
  restoreContext(id: string): void;
}

export interface StillRequest {
  frame: number;
  progress: number;
}

declare global {
  interface Window {
    __POTTERY_EFFECTS__?: EffectsProbe;
    __POTTERY_STILL__?: Partial<StillRequest>;
  }
}

export interface ProbeSource {
  readonly entry: ProbeCanvas;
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
  return () => {
    sources.delete(source.entry.id);
    const i = p.canvases.indexOf(source.entry);
    if (i >= 0) p.canvases.splice(i, 1);
  };
}

/** The still verify asked for, read once when a canvas mounts. */
export function stillRequest(): StillRequest | null {
  if (typeof window === "undefined" || !window.__POTTERY_STILL__) return null;
  const s = window.__POTTERY_STILL__;
  return { frame: Number(s.frame) || 0, progress: Number(s.progress) || 0 };
}
