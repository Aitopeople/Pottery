/**
 * The canvas clock and frame scheduler. Time advances only by timestamps, only while the canvas is on screen,
 * the tab is visible and nothing holds it (pause, reduced motion, a still). A frame loop is scheduled only when
 * something will change: the plan animates, a binding is settling, or a frame was asked for.
 */

/** dt is clamped to [0.5 ms, 100 ms], so a long stall never jumps the animation. */
export const DT_MIN_MS = 0.5;
export const DT_MAX_MS = 100;
/** Ctx.time is wrapped to [0, 1000) s on the CPU: highp floats keep their precision. */
export const TIME_WRAP_S = 1000;
/** Until the display's refresh interval is known. */
const DEFAULT_REFRESH_MS = 1000 / 60;
/** Gaps between callbacks kept to tell the refresh interval, and how many are enough. */
const GAPS = 24;
const MIN_GAPS = 8;
/** A longer gap is a stall, not a refresh. */
const MAX_GAP_MS = 50;
/** How far over the target rate a canvas may draw to stay in step with the display. */
const OVER_TARGET = 1.35;

/**
 * Draw on every n-th refresh. Frames stay evenly spaced only at a whole fraction of the display's rate, so take the
 * first one at or above the target when it is at most about a third over (75 Hz: 75 for 60, 37.5 for 30), else the
 * next one down (90 Hz: 45 for 60).
 */
export function refreshesPerFrame(refreshMs: number, fps: number): number {
  const ratio = 1000 / refreshMs / fps;
  const n = Math.max(1, Math.floor(ratio + 0.05));
  return ratio / n > OVER_TARGET ? n + 1 : n;
}

/** The display's refresh interval from the gaps between callbacks: missed refreshes only lengthen some of them. */
export function refreshInterval(gaps: readonly number[]): number {
  if (gaps.length < MIN_GAPS) return DEFAULT_REFRESH_MS;
  const sorted = [...gaps].sort((a, b) => a - b);
  // The mean of the single gaps, not one of them: some browsers round timestamps to a millisecond.
  const single = sorted.filter((g) => g <= sorted[Math.floor(sorted.length / 4)] * 1.5);
  return single.reduce((a, b) => a + b, 0) / single.length;
}

export function clampDt(ms: number): number {
  return Math.min(DT_MAX_MS, Math.max(DT_MIN_MS, ms));
}

export function wrapTime(seconds: number): number {
  const t = seconds % TIME_WRAP_S;
  return t < 0 ? t + TIME_WRAP_S : t;
}

export interface Scheduler {
  request(cb: (timestamp: number) => void): number;
  cancel(id: number): void;
}

export const browserScheduler: Scheduler = {
  request: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id),
};

export interface Gates {
  /** Intersecting the viewport. Fully off screen stops the loop. */
  onScreen: boolean;
  /** `document.visibilityState === "visible"`. */
  pageVisible: boolean;
  /** Something to draw with (a context and a ready program, or a program still compiling to poll). */
  ready: boolean;
  /** The pause toggle. */
  paused: boolean;
  /** Reduced motion: time stops on the still. */
  reduced: boolean;
  /** `__POTTERY_STILL__`: render once, never loop. */
  still: boolean;
}

export interface FrameTick {
  /** The rAF timestamp. */
  now: number;
  /** ms since the last drawn frame, clamped; 0 on the first frame after a stop. */
  dt: number;
  /** Whether this tick draws (false: a skipped tick under the fps cap, kept for polling). */
  draw: boolean;
}

/**
 * Returns true when the frame wants another one even though nothing animates (a smoothed value still
 * settling, a program still compiling).
 */
export type FrameHandler = (tick: FrameTick) => boolean;

export class FrameClock {
  /** Time advanced so far, in ms (before `offsetMs` and the wrap). */
  elapsedMs = 0;
  /** Added to `elapsedMs` for Ctx.time: the effects' `firstFrameOffset`. */
  offsetMs = 0;
  /** The plan animates on its own. */
  continuous = false;
  /** The target: 30 with only time bindings, 60 with a live pointer or scroll binding. */
  fps: 30 | 60 = 30;
  frames = 0;

  readonly gates: Gates = { onScreen: false, pageVisible: true, ready: false, paused: false, reduced: false, still: false };
  private rafId: number | null = null;
  private lastDraw: number | null = null;
  private lastTick: number | null = null;
  private readonly gaps: number[] = [];
  private pending = false;
  private wantsMore = false;
  private destroyed = false;
  private readonly onFrame: FrameHandler;
  private readonly scheduler: Scheduler;

  constructor(onFrame: FrameHandler, scheduler: Scheduler = browserScheduler) {
    this.onFrame = onFrame;
    this.scheduler = scheduler;
  }

  /** Ctx.time in seconds, wrapped. */
  get time(): number {
    return wrapTime((this.elapsedMs + this.offsetMs) / 1000);
  }

  /** True when no frame loop is scheduled. */
  get idle(): boolean {
    return this.rafId === null;
  }

  /** Whether time moves: something animates and nothing holds it. */
  get advancing(): boolean {
    const g = this.gates;
    return this.continuous && !g.paused && !g.reduced && !g.still;
  }

  /** Whether the canvas moves on its own (for the pause control): it would advance if not paused. */
  get movesOnItsOwn(): boolean {
    const g = this.gates;
    return this.continuous && !g.reduced && !g.still;
  }

  set(gates: Partial<Gates>): void {
    const wasDrawable = this.drawable;
    Object.assign(this.gates, gates);
    // Coming back from a stop: the next frame starts a new dt run instead of counting the time away.
    if (!wasDrawable || !this.advancing) this.lastDraw = null;
    if (this.drawable && !wasDrawable) this.pending = true;
    this.schedule();
  }

  setContinuous(continuous: boolean): void {
    this.continuous = continuous;
    this.schedule();
  }

  setFps(fps: 30 | 60): void {
    this.fps = fps;
  }

  /** Draw one frame at the next opportunity (a prop changed, a resize, the theme). */
  invalidate(): void {
    this.pending = true;
    this.schedule();
  }

  /** Set the time directly (a still, reduced motion), and draw it. */
  seek(elapsedMs: number): void {
    this.elapsedMs = elapsedMs;
    this.invalidate();
  }

  destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) this.scheduler.cancel(this.rafId);
    this.rafId = null;
  }

  private get drawable(): boolean {
    const g = this.gates;
    return g.ready && g.pageVisible && (g.onScreen || g.still);
  }

  private get wanted(): boolean {
    if (this.destroyed || !this.drawable) return false;
    if (this.gates.still) return this.pending || this.wantsMore;
    return this.advancing || this.pending || this.wantsMore;
  }

  private schedule(): void {
    if (this.wanted) {
      if (this.rafId === null) this.rafId = this.scheduler.request(this.tick);
    } else if (this.rafId !== null) {
      this.scheduler.cancel(this.rafId);
      this.rafId = null;
      this.lastDraw = null;
    }
    if (this.rafId === null) this.lastTick = null;
  }

  private readonly tick = (now: number): void => {
    this.rafId = null;
    if (!this.wanted) {
      this.lastTick = null;
      return;
    }
    const gap = this.lastTick === null ? 0 : now - this.lastTick;
    this.lastTick = now;
    if (gap > 0 && gap <= MAX_GAP_MS && this.gaps.push(gap) > GAPS) this.gaps.shift();
    const refresh = refreshInterval(this.gaps);
    // Half a refresh early: timestamps jitter.
    const interval = (refreshesPerFrame(refresh, this.fps) - 0.5) * refresh;
    const sinceDraw = this.lastDraw === null ? Infinity : now - this.lastDraw;
    // The cap applies to continuous motion; an asked-for frame (a prop change) draws at once.
    const draw = this.pending || sinceDraw >= interval;
    let dt = 0;
    if (draw) {
      dt = this.lastDraw === null ? 0 : clampDt(sinceDraw);
      if (this.advancing) this.elapsedMs += dt;
      this.lastDraw = now;
      this.pending = false;
      this.frames++;
    }
    this.wantsMore = this.onFrame({ now, dt, draw });
    this.schedule();
  };
}
