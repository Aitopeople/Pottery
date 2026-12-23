/**
 * Frame-time governor. A canvas has a base size (`scale` 1, sizing.ts). It moves in two ranges:
 *
 * - Above the base, a canvas with edges draws at the screen's resolution. It keeps that while a frame takes under
 *   0.6 of its interval. Past that it gives back what the overrun calls for, ×0.85 or more at once, down to the base.
 * - Below the base, T2 and T3 canvases only: frames over 40 ms scale it down by ×0.85, not below 0.5.
 *
 * What counts is the share of recent frames, not their total: a frame that stalls now and then never adds up.
 * Going back up by ×1.1 waits for 180 fast frames. A raise the GPU cannot hold doubles that wait, so a borderline
 * device settles instead of oscillating, and no scale is final.
 */

export const SLOW_MS = 40;
export const SLOW_FRAMES = 20;
export const FAST_MS = 18;
export const FAST_FRAMES = 180;
export const DOWN = 0.85;
export const UP = 1.1;
export const MIN_SCALE = 0.5;
/**
 * Of the frame interval, above the base: the extra pixels must leave the page room to work. Polling adds 3 to 4 ms to
 * the time seen on a fast GPU, so "fast" has to leave room for that at 60 fps (7.5 ms).
 */
export const DETAIL_SLOW = 0.6;
export const DETAIL_FAST = 0.45;
/** What a frame that is not slow takes off the slow count: only over a third of recent frames adds up. */
const SLOW_LEAK = 0.5;
/** What a frame that is not fast takes off the fast count: up to one in twenty may be late. */
const FAST_LEAK = 20;
/** A drop this soon after a raise means the raise was too much. */
const BOUNCE_FRAMES = 900;
const MAX_WAIT = FAST_FRAMES * 32;

export class Governor {
  scale = 1;
  private min = 1;
  private max = 1;
  private slow = 0;
  /** The slow frames' times added up, since the count was last empty. */
  private slowMs = 0;
  private slowSeen = 0;
  private fast = 0;
  private wait = FAST_FRAMES;
  private sinceRaise: number | null = null;

  /** How far this canvas may go. One at its largest size stays at its largest; the rest keep their scale. */
  limit(min: number, max: number): void {
    const largest = this.scale === this.max;
    this.min = min;
    this.max = max;
    this.scale = largest ? max : Math.min(max, Math.max(min, this.scale));
  }

  /** The scale as a share of the largest one: 1 when frame time takes nothing away. */
  get share(): number {
    return this.scale / this.max;
  }

  /**
   * Record one frame; returns true when the scale changed. The GPU time is only known to lie between `least` and
   * `most`: slow needs even the least to be slow, and fast needs the most to be fast.
   */
  record(least: number, most: number, intervalMs: number): boolean {
    if (this.min === this.max) return false;
    if (this.sinceRaise !== null) this.sinceRaise++;
    const limit = this.scale > 1 ? DETAIL_SLOW * intervalMs : SLOW_MS;
    if (this.slow === 0) this.slowMs = this.slowSeen = 0;
    if (least > limit) {
      this.slow++;
      this.slowSeen++;
      this.slowMs += least;
    } else this.slow = Math.max(0, this.slow - SLOW_LEAK);
    this.fast = most < (this.scale >= 1 ? DETAIL_FAST * intervalMs : FAST_MS) ? this.fast + 1 : Math.max(0, this.fast - FAST_LEAK);

    if (this.slow >= SLOW_FRAMES) {
      const over = this.slowMs / this.slowSeen / limit;
      this.slow = this.fast = 0;
      if (this.scale <= this.min) return false;
      if (this.sinceRaise !== null) {
        this.wait = this.sinceRaise <= BOUNCE_FRAMES ? Math.min(MAX_WAIT, this.wait * 2) : Math.max(FAST_FRAMES, this.wait / 2);
        this.sinceRaise = null;
      }
      // The base is a stop of its own on the way down and up: its size is what the budgets are set for.
      // Above it the pixels are extra, so they go at once: time follows the pixels, the scale squared.
      const down = this.scale > 1 ? Math.min(DOWN, Math.sqrt(DOWN / over)) : DOWN;
      this.scale = Math.max(this.scale > 1 ? 1 : this.min, round(this.scale * down));
      return true;
    }
    if (this.fast >= this.wait) {
      this.slow = this.fast = 0;
      if (this.scale >= this.max) return false;
      this.scale = Math.min(this.scale < 1 ? 1 : this.max, round(this.scale * UP));
      this.sinceRaise = 0;
      return true;
    }
    return false;
  }
}

const round = (n: number) => Math.round(n * 1000) / 1000;
