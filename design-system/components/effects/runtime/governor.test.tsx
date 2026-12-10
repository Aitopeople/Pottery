import { describe, expect, it } from "vitest";
import { FAST_FRAMES, Governor, MIN_SCALE, SLOW_FRAMES } from "./governor";

const feed = (g: Governor, ms: number, n: number) => {
  let changes = 0;
  for (let i = 0; i < n; i++) if (g.record(ms)) changes++;
  return changes;
};

describe("Governor", () => {
  it("scales down by 0.85 after 20 frames over 40 ms", () => {
    const g = new Governor(true);
    expect(feed(g, 50, SLOW_FRAMES - 1)).toBe(0);
    expect(g.scale).toBe(1);
    expect(feed(g, 50, 1)).toBe(1);
    expect(g.scale).toBe(0.85);
  });

  it("counts slow frames even with normal frames between them", () => {
    const g = new Governor(true);
    for (let i = 0; i < SLOW_FRAMES; i++) {
      g.record(45);
      g.record(25);
    }
    expect(g.scale).toBe(0.85);
  });

  it("never goes below 0.5", () => {
    const g = new Governor(true);
    feed(g, 100, SLOW_FRAMES * 20);
    expect(g.scale).toBe(MIN_SCALE);
  });

  it("scales back by 1.1 after 180 frames in a row under 18 ms, not above 1", () => {
    const g = new Governor(true);
    feed(g, 50, SLOW_FRAMES);
    expect(g.scale).toBe(0.85);
    feed(g, 10, FAST_FRAMES - 1);
    g.record(25); // breaks the run
    feed(g, 10, FAST_FRAMES - 1);
    expect(g.scale).toBe(0.85);
    feed(g, 10, 1);
    expect(g.scale).toBe(0.935);
    feed(g, 10, FAST_FRAMES * 3);
    expect(g.scale).toBe(1);
  });

  it("stays where it is after three round trips", () => {
    const g = new Governor(true);
    for (let trip = 0; trip < 3; trip++) {
      feed(g, 50, SLOW_FRAMES);
      feed(g, 10, FAST_FRAMES);
    }
    expect(g.fixed).toBe(true);
    const scale = g.scale;
    expect(feed(g, 100, SLOW_FRAMES * 5)).toBe(0);
    expect(g.scale).toBe(scale);
  });

  it("does nothing for T0 and T1 canvases", () => {
    const g = new Governor(false);
    expect(feed(g, 100, 200)).toBe(0);
    expect(g.scale).toBe(1);
  });
});
