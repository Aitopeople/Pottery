/**
 * Render size: the canvas's device pixels, capped by DPR (1.5 for fields and gradients, 2 when a layer has
 * SDF edges), by the page's pixel budget across every canvas with a context (2.4 M on a fine pointer, 1.2 M on
 * a coarse pointer or with saveData; above it every canvas scales by the square root of the ratio), by a
 * longest side of 2400, and by the governor.
 */

import type { LayerNode } from "./peers";

export const DPR_FIELD = 1.5;
export const DPR_EDGES = 2;
export const BUDGET_FINE = 2_400_000;
export const BUDGET_COARSE = 1_200_000;
export const MAX_SIDE = 2400;

export interface MeasuredSize {
  cssWidth: number;
  cssHeight: number;
  /** From `devicePixelContentBoxSize`, when the browser gives it: exact physical pixels. */
  deviceWidth?: number;
  deviceHeight?: number;
  /** `devicePixelRatio`, used when device pixels are not given. */
  dpr: number;
}

export interface RenderSize {
  width: number;
  height: number;
  /** Render pixels per CSS pixel, after every cap. */
  pixelRatio: number;
}

/** 2 when any layer draws edges (a `shape`), else 1.5. */
export function dprCap(nodes: LayerNode[]): number {
  const walk = (list: LayerNode[]): boolean => list.some((n) => n.effect.kind === "shape" || (n.children ? walk(n.children) : false));
  return walk(nodes) ? DPR_EDGES : DPR_FIELD;
}

export function pageBudget(env: { coarse: boolean; saveData: boolean }): number {
  return env.coarse || env.saveData ? BUDGET_COARSE : BUDGET_FINE;
}

/** The device pixel ratio the canvas would render at before the budget: its own, capped. */
export function cappedRatio(m: MeasuredSize, cap: number): number {
  const own = m.deviceWidth && m.cssWidth > 0 ? m.deviceWidth / m.cssWidth : m.dpr;
  return Math.min(own || 1, cap);
}

/** Pixels the canvas would like (before the page budget and the governor). */
export function desiredPixels(m: MeasuredSize, cap: number): number {
  const r = cappedRatio(m, cap);
  return Math.round(m.cssWidth * r) * Math.round(m.cssHeight * r);
}

/** The linear scale every canvas takes so the page stays within its budget. */
export function budgetScale(totalPixels: number, budget: number): number {
  return totalPixels > budget ? Math.sqrt(budget / totalPixels) : 1;
}

export function renderSize(m: MeasuredSize, opts: { cap: number; budgetScale: number; governorScale: number }): RenderSize {
  if (m.cssWidth <= 0 || m.cssHeight <= 0) return { width: 0, height: 0, pixelRatio: 0 };
  let ratio = cappedRatio(m, opts.cap) * opts.budgetScale * opts.governorScale;
  const longest = Math.max(m.cssWidth, m.cssHeight) * ratio;
  if (longest > MAX_SIDE) ratio *= MAX_SIDE / longest;
  const width = Math.max(1, Math.round(m.cssWidth * ratio));
  const height = Math.max(1, Math.round(m.cssHeight * ratio));
  return { width, height, pixelRatio: ratio };
}

/** A pass's target size: the render size times the pass's `scale`, at least 1 px. */
export function passSize(size: RenderSize, scale: number): [number, number] {
  return [Math.max(1, Math.round(size.width * scale)), Math.max(1, Math.round(size.height * scale))];
}

/**
 * The page's pixel budget, shared by every canvas. A canvas reports the pixels it wants while it holds a
 * context; every member is told when the common scale changes.
 */
export class PixelBudget {
  private readonly members = new Map<object, { pixels: number; onScale: (scale: number) => void }>();
  private scale = 1;

  constructor(private budget: () => number) {}

  set(member: object, pixels: number, onScale: (scale: number) => void): number {
    this.members.set(member, { pixels, onScale });
    this.update(member);
    return this.scale;
  }

  remove(member: object): void {
    if (this.members.delete(member)) this.update(null);
  }

  get current(): number {
    return this.scale;
  }

  /** Recompute (after a pointer or saveData change). */
  update(except: object | null = null): void {
    let total = 0;
    for (const m of this.members.values()) total += m.pixels;
    const next = budgetScale(total, this.budget());
    if (Math.abs(next - this.scale) < 1e-4) return;
    this.scale = next;
    for (const [key, m] of this.members) if (key !== except) m.onScale(next);
  }
}

/**
 * Watch an element's size: `devicePixelContentBoxSize` first (exact device pixels), else the content box
 * times `devicePixelRatio`. A DPR change (zoom, moving the window to another screen) re-reports.
 */
export function observeSize(el: Element, onSize: (m: MeasuredSize) => void): () => void {
  let last: MeasuredSize | null = null;
  const report = (m: MeasuredSize) => {
    last = m;
    onSize(m);
  };
  const ro = new ResizeObserver((entries) => {
    const e = entries[entries.length - 1];
    const dpr = window.devicePixelRatio || 1;
    const box = e.contentBoxSize?.[0];
    const cssWidth = box ? box.inlineSize : e.contentRect.width;
    const cssHeight = box ? box.blockSize : e.contentRect.height;
    const device = e.devicePixelContentBoxSize?.[0];
    report({ cssWidth, cssHeight, deviceWidth: device?.inlineSize, deviceHeight: device?.blockSize, dpr });
  });
  try {
    ro.observe(el, { box: "device-pixel-content-box" });
  } catch {
    ro.observe(el);
  }
  let mq: MediaQueryList | null = null;
  const onDpr = () => {
    watchDpr();
    // devicePixelContentBoxSize re-reports on its own; the content-box fallback needs the new ratio.
    if (last && last.deviceWidth === undefined) report({ ...last, dpr: window.devicePixelRatio || 1 });
  };
  const watchDpr = () => {
    mq?.removeEventListener("change", onDpr);
    mq = typeof matchMedia === "function" ? matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`) : null;
    mq?.addEventListener?.("change", onDpr);
  };
  watchDpr();
  return () => {
    ro.disconnect();
    mq?.removeEventListener?.("change", onDpr);
  };
}
