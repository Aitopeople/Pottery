/**
 * The pointer's recent path for `sdf.capsuleTrail` and the pointer layers: a ring of 16 points, newest first, in
 * canvas CSS px (y up). A point is recorded when the pointer has moved `spacing` px from the newest one (by
 * distance, not per frame, so 16 points cover the same path at any frame rate); between records the newest point
 * follows the pointer. Each point ages by the frame's dt and drops out after `life` ms. Without a pointer (touch,
 * reduced motion, outside the canvas: Ctx.pointer is (-1, -1)) nothing is recorded and the trail ages out.
 */

export const TRAIL_POINTS = 16;

export class PointerTrail {
  /** x, y in px, age 0–1 (of `life`), 0. Newest first; `count` are in use. */
  readonly points = new Float32Array(TRAIL_POINTS * 4);
  count = 0;
  /** ms each point has lived. */
  private ages = new Float32Array(TRAIL_POINTS);

  /**
   * Step the trail. `pointer` is Ctx.pointer (uv, y up, (-1, -1) when there is none), `res` the canvas size in CSS px.
   * Returns true while points remain (the trail still draws).
   */
  step(pointer: readonly [number, number], res: readonly [number, number], dtMs: number, spacing: number, life: number): boolean {
    const dt = Math.max(0, dtMs);
    let n = 0;
    // Age, and drop the points past their life (the oldest are at the end).
    for (let i = 0; i < this.count; i++) {
      const age = this.ages[i] + dt;
      if (age >= life) break;
      this.ages[i] = age;
      n++;
    }
    this.count = n;
    const has = pointer[0] >= 0 && pointer[1] >= 0 && pointer[0] !== -1;
    if (has) {
      const x = pointer[0] * res[0];
      const y = pointer[1] * res[1];
      const hx = this.points[0];
      const hy = this.points[1];
      if (this.count === 0 || Math.hypot(x - hx, y - hy) >= spacing) {
        this.unshift(x, y);
      } else {
        // The head follows the pointer; it stays young while the pointer moves.
        this.points[0] = x;
        this.points[1] = y;
        if (Math.hypot(x - hx, y - hy) > 0.5) this.ages[0] = 0;
      }
    }
    for (let i = 0; i < this.count; i++) this.points[i * 4 + 2] = this.ages[i] / life;
    return this.count > 0;
  }

  private unshift(x: number, y: number): void {
    const keep = Math.min(this.count, TRAIL_POINTS - 1);
    this.points.copyWithin(4, 0, keep * 4);
    this.ages.copyWithin(1, 0, keep);
    this.points[0] = x;
    this.points[1] = y;
    this.points[2] = 0;
    this.points[3] = 0;
    this.ages[0] = 0;
    this.count = keep + 1;
  }

  /** The points as `vec4[16]` values for an extra uniform: [x, y, age, 0] each. */
  uniform(): number[][] {
    const out: number[][] = [];
    for (let i = 0; i < TRAIL_POINTS; i++) out.push(i < this.count ? [this.points[i * 4], this.points[i * 4 + 1], this.points[i * 4 + 2], 0] : [0, 0, 1, 0]);
    return out;
  }

  clear(): void {
    this.count = 0;
  }
}

/** The trail kept in a layer's cpu state, made on first use. */
export function trailIn(state: Record<string, unknown>): PointerTrail {
  let t = state.trail as PointerTrail | undefined;
  if (!t) state.trail = t = new PointerTrail();
  return t;
}
