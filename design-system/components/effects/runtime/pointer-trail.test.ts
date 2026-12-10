import { describe, expect, it } from "vitest";
import { PointerTrail, TRAIL_POINTS, trailIn } from "./pointer-trail";

const RES = [400, 200] as const;
/** The pointer at canvas px (x, y), as Ctx.pointer gives it (uv). */
const at = (x: number, y: number) => [x / RES[0], y / RES[1]] as const;

describe("PointerTrail", () => {
  it("records a point each time the pointer moves `spacing` px, newest first", () => {
    const t = new PointerTrail();
    t.step(at(0, 100), RES, 16, 12, 1000);
    t.step(at(5, 100), RES, 16, 12, 1000);
    // 5 px: the head follows the pointer, no new point.
    expect(t.count).toBe(1);
    expect([t.points[0], t.points[1]]).toEqual([5, 100]);
    t.step(at(20, 100), RES, 16, 12, 1000);
    expect(t.count).toBe(2);
    expect([t.points[0], t.points[4]]).toEqual([20, 5]);
  });

  it("keeps 16 points at most", () => {
    const t = new PointerTrail();
    for (let i = 0; i < 40; i++) t.step(at(i * 20, 100), RES, 1, 12, 10_000);
    expect(t.count).toBe(TRAIL_POINTS);
  });

  it("ages points by dt and drops them after `life`, so the path fades the same at any frame rate", () => {
    const fast = new PointerTrail();
    const slow = new PointerTrail();
    fast.step(at(10, 10), RES, 0, 12, 500);
    slow.step(at(10, 10), RES, 0, 12, 500);
    for (let i = 0; i < 30; i++) fast.step([-1, -1], RES, 1000 / 120, 12, 500);
    for (let i = 0; i < 15; i++) slow.step([-1, -1], RES, 1000 / 60, 12, 500);
    expect(fast.points[2]).toBeCloseTo(slow.points[2], 5);
    expect(fast.points[2]).toBeCloseTo(0.5, 5);
    expect(fast.step([-1, -1], RES, 300, 12, 500)).toBe(false);
    expect(fast.count).toBe(0);
  });

  it("records nothing without a pointer (touch, reduced motion)", () => {
    const t = new PointerTrail();
    expect(t.step([-1, -1], RES, 16, 12, 1000)).toBe(false);
    expect(t.count).toBe(0);
  });

  it("fills 16 vec4 slots, unused ones fully aged", () => {
    const t = new PointerTrail();
    t.step(at(40, 50), RES, 16, 12, 1000);
    const u = t.uniform();
    expect(u).toHaveLength(TRAIL_POINTS);
    expect(u[0]).toEqual([40, 50, 0, 0]);
    expect(u[1]).toEqual([0, 0, 1, 0]);
  });

  it("lives in a layer's cpu state, one per layer", () => {
    const state: Record<string, unknown> = {};
    expect(trailIn(state)).toBe(trailIn(state));
    expect(trailIn({})).not.toBe(trailIn(state));
  });
});
