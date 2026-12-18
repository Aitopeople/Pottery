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
    expect([t.points[0], t.points[4]]).toEqual([20, 0]);
  });

  it.each([2, 4, 8, 12, 16, 80, 240])("keeps the same path for %i px input samples", (delta) => {
    const t = new PointerTrail();
    for (let x = 0; x <= 240; x += delta) t.step(at(x, 100), RES, delta, 12, 1000);
    expect(t.count).toBe(16);
    expect(t.uniform().map(([x]) => x)).toEqual(Array.from({ length: 16 }, (_, i) => 240 - 12 * i));
    t.step([-1, -1], RES, 16, 12, 1000);
    t.step(at(40, 120), RES, 16, 12, 1000);
    expect(t.count).toBe(1);
    expect(t.uniform()[0]).toEqual([40, 120, 0, 0]);
  });

  it.each([0.5, 2, 4, 6, 12])("expires the anchor on time for %i px samples", (step) => {
    const trail = new PointerTrail();
    trail.step(at(0, 0), RES, 0, 12, 100);
    for (let x = step; x <= 12; x += step) trail.step(at(x, 0), RES, 8 * step, 12, 100);
    expect(trail.count).toBe(2);
    expect(trail.uniform()[1][2]).toBeCloseTo(0.96, 5);
    trail.step(at(12, 0), RES, 16, 12, 100);
    expect(trail.count).toBe(1);
  });

  it("does not bring an expired anchor back or give a burst of interpolated points one age", () => {
    const trail = new PointerTrail();
    trail.step(at(0, 0), RES, 0, 12, 100);
    for (let x = 2; x <= 12; x += 2) trail.step(at(x, 0), RES, 20, 12, 100);
    expect(trail.count).toBe(1);
    trail.step(at(48, 0), RES, 90, 12, 100);
    const ages = trail.uniform().slice(0, trail.count).map(([, , age]) => Math.round(age * 100));
    expect(ages).toEqual([0, 30, 60, 90]);
  });

  it("keeps distance across a corner and decays after the pointer stops", () => {
    const t = new PointerTrail();
    for (const p of [at(0, 0), at(8, 0), at(8, 8), at(8, 16)]) t.step(p, RES, 10, 12, 100);
    expect(t.count).toBe(3);
    expect(t.uniform().slice(0, 3).map(([x, y]) => [x, y])).toEqual([[8, 16], [8, 4], [0, 0]]);
    t.step(at(8, 16), RES, 110, 12, 100);
    expect(t.count).toBe(1);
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
