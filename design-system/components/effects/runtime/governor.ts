/**
 * Frame-time governor for T2 and T3 canvases. 20 frames over 40 ms scale the render down by ×0.85 (not below
 * 0.5); 180 frames under 18 ms in a row scale it back up by ×1.1 (not above 1). After three round trips (down,
 * then back up) the scale stays where it is, so a borderline device does not oscillate forever.
 */

export const SLOW_MS = 40;
export const SLOW_FRAMES = 20;
export const FAST_MS = 18;
export const FAST_FRAMES = 180;
export const DOWN = 0.85;
export const UP = 1.1;
export const MIN_SCALE = 0.5;
export const ROUND_TRIPS = 3;

export class Governor {
  scale = 1;
  /** No more changes: three round trips happened. */
  fixed = false;
  private slow = 0;
  private fast = 0;
  private trips = 0;
  private wentDown = false;

  constructor(readonly enabled: boolean) {}

  /** Record one frame's time; returns true when the scale changed. */
  record(frameMs: number): boolean {
    if (!this.enabled || this.fixed) return false;
    if (frameMs > SLOW_MS) this.slow++;
    if (frameMs < FAST_MS) this.fast++;
    else this.fast = 0;

    if (this.slow >= SLOW_FRAMES) {
      this.reset();
      const next = Math.max(MIN_SCALE, round(this.scale * DOWN));
      if (next === this.scale) return false;
      this.scale = next;
      this.wentDown = true;
      return true;
    }
    if (this.fast >= FAST_FRAMES) {
      this.reset();
      if (this.scale >= 1) return false;
      this.scale = Math.min(1, round(this.scale * UP));
      if (this.wentDown) {
        this.wentDown = false;
        if (++this.trips >= ROUND_TRIPS) this.fixed = true;
      }
      return true;
    }
    return false;
  }

  private reset(): void {
    this.slow = 0;
    this.fast = 0;
  }
}

const round = (n: number) => Math.round(n * 1000) / 1000;
