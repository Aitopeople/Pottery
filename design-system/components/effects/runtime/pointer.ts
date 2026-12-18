/**
 * The page's pointer: one passive window listener shared by every canvas, attached while any canvas needs it.
 * It only stores the last client position; each canvas maps it to its own uv and smooths it with
 * `1 - exp(-dt / τ)` in its frame. Pointer input is used only on `(hover: hover) and (pointer: fine)`.
 */

export const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
/** Smoothing time constant for Ctx.pointer and pointer bindings without `smoothing`, in ms. */
export const DEFAULT_TAU_MS = 120;
/** Below this distance (in uv) a smoothed value counts as settled and stops asking for frames. */
export const SETTLED = 1e-4;

export interface PointerSample {
  /** Client coordinates in CSS px. */
  x: number;
  y: number;
  /** The pointer is over the page. */
  inside: boolean;
  /** Incremented on every event, so a canvas knows something moved. */
  version: number;
}

const state: PointerSample = { x: 0, y: 0, inside: false, version: 0 };
const subscribers = new Set<() => void>();
let attached = false;

function onMove(e: PointerEvent): void {
  if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
  state.x = e.clientX;
  state.y = e.clientY;
  state.inside = true;
  state.version++;
  for (const s of subscribers) s();
}

function onLeave(e: PointerEvent | MouseEvent | Event): void {
  if ("pointerType" in e && e.pointerType === "touch") return;
  // `relatedTarget` null on the document means the pointer left the window.
  if ((e as MouseEvent).relatedTarget) return;
  state.inside = false;
  state.version++;
  for (const s of subscribers) s();
}

/** Subscribe to pointer movement; the listener is attached for the first subscriber and removed after the last. */
export function subscribePointer(onChange: () => void): () => void {
  subscribers.add(onChange);
  if (!attached && typeof window !== "undefined") {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointercancel", onLeave, { passive: true });
    window.addEventListener("blur", onLeave);
    document.documentElement.addEventListener("pointerleave", onLeave, { passive: true });
    attached = true;
  }
  return () => {
    subscribers.delete(onChange);
    if (attached && subscribers.size === 0) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointercancel", onLeave);
      window.removeEventListener("blur", onLeave);
      state.inside = false;
      document.documentElement.removeEventListener("pointerleave", onLeave);
      attached = false;
    }
  };
}

export function pointerSample(): Readonly<PointerSample> {
  return state;
}

export function isFinePointer(): boolean {
  return typeof matchMedia === "function" && matchMedia(FINE_POINTER_QUERY).matches;
}

/** The exponential smoothing factor for a step of `dtMs` with time constant `tauMs`. */
export function smoothingFactor(dtMs: number, tauMs: number): number {
  if (tauMs <= 0) return 1;
  return 1 - Math.exp(-dtMs / tauMs);
}

/** A smoothed 2D value: moves toward its target by `1 - exp(-dt/τ)` each frame. */
export class Smoothed2 {
  x: number;
  y: number;
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  /** Step toward the target; returns true while still settling. */
  step(tx: number, ty: number, dtMs: number, tauMs: number): boolean {
    const k = smoothingFactor(dtMs, tauMs);
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
    const settling = Math.abs(tx - this.x) > SETTLED || Math.abs(ty - this.y) > SETTLED;
    if (!settling) {
      this.x = tx;
      this.y = ty;
    }
    return settling;
  }
  jump(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }
}

/** Reset for tests. */
export function resetPointerForTests(): void {
  state.x = 0;
  state.y = 0;
  state.inside = false;
  state.version = 0;
}
