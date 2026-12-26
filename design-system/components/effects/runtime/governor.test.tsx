import { describe, expect, it } from "vitest";
import { FAST_FRAMES, Governor, MIN_SCALE, SLOW_FRAMES } from "./governor";

const AT_30 = 1000 / 30;
const AT_60 = 1000 / 60;
const feed = (g: Governor, ms: number, n: number, interval = AT_30) => {
  let changes = 0;
  for (let i = 0; i < n; i++) if (g.record(ms, ms, interval)) changes++;
  return changes;
};
/** T2 and T3 go down to half the base; a canvas with edges goes up to `max`. */
const governor = (min: number, max = 1) => {
  const g = new Governor();
  g.limit(min, max);
  return g;
};

describe("Governor", () => {
  it("scales down by 0.85 after 20 frames over 40 ms", () => {
    const g = governor(MIN_SCALE);
    expect(feed(g, 50, SLOW_FRAMES - 1)).toBe(0);
    expect(g.scale).toBe(1);
    expect(feed(g, 50, 1)).toBe(1);
    expect(g.scale).toBe(0.85);
  });

  it("counts slow frames even with normal frames between them", () => {
    const g = governor(MIN_SCALE);
    for (let i = 0; i < SLOW_FRAMES * 2; i++) {
      feed(g, 45, 1);
      feed(g, 25, 1);
    }
    expect(g.scale).toBe(0.85);
  });

  it("does not add up frames that stall now and then: one in fifty for ten minutes", () => {
    const g = governor(MIN_SCALE);
    for (let i = 0; i < 30 * 600; i++) feed(g, i % 50 ? 20 : 60, 1);
    expect(g.scale).toBe(1);
  });

  it("does not take a busy page for a busy GPU: the frame may have been done long before it was seen done", () => {
    const g = governor(MIN_SCALE);
    for (let i = 0; i < SLOW_FRAMES * 10; i++) g.record(4, 200, AT_30);
    expect(g.scale).toBe(1);
  });

  it("never goes below 0.5", () => {
    const g = governor(MIN_SCALE);
    feed(g, 100, SLOW_FRAMES * 20);
    expect(g.scale).toBe(MIN_SCALE);
  });

  it("scales back by 1.1 after 180 fast frames, not above 1, and forgives a few late ones", () => {
    const g = governor(MIN_SCALE);
    feed(g, 50, SLOW_FRAMES);
    feed(g, 10, FAST_FRAMES - 1);
    expect(g.scale).toBe(0.85);
    feed(g, 10, 1);
    expect(g.scale).toBe(0.935);
    for (let i = 0; i < FAST_FRAMES * 3; i++) feed(g, i % 100 ? 10 : 60, 1);
    expect(g.scale).toBe(1);
  });

  it("waits twice as long after each raise the GPU cannot hold, but never gives up", () => {
    const g = governor(MIN_SCALE);
    const wait = () => {
      let n = 0;
      while (!feed(g, 10, 1)) n++;
      return n + 1;
    };
    feed(g, 50, SLOW_FRAMES);
    expect(wait()).toBe(FAST_FRAMES);
    feed(g, 50, SLOW_FRAMES);
    expect(wait()).toBe(FAST_FRAMES * 2);
    feed(g, 50, SLOW_FRAMES);
    expect(wait()).toBe(FAST_FRAMES * 4);
    for (let i = 0; i < 10; i++) {
      feed(g, 50, SLOW_FRAMES);
      expect(wait()).toBeLessThanOrEqual(FAST_FRAMES * 32);
    }
    // The load is gone: the canvas gets all the way back.
    feed(g, 5, FAST_FRAMES * 32 * 10);
    expect(g.scale).toBe(1);
  });

  it("does nothing for a T0 or T1 canvas without edges", () => {
    const g = governor(1);
    expect(feed(g, 100, 200)).toBe(0);
    expect(g.scale).toBe(1);
  });

  it("starts a canvas with edges at its full size and keeps it while frames leave the page room", () => {
    const g = governor(1, 1.6);
    expect(g.scale).toBe(1.6);
    expect(feed(g, 9, 2000, AT_60)).toBe(0);
    expect(feed(g, 19, 2000, AT_30)).toBe(0);
    expect(g.share).toBe(1);
  });

  it("gives the extra back when they do not, stops at the base, and takes it again when there is room", () => {
    const g = governor(1, 1.6);
    feed(g, 11, SLOW_FRAMES, AT_60);
    expect(g.scale).toBe(1.36);
    feed(g, 11, SLOW_FRAMES * 20, AT_60);
    expect(g.scale).toBe(1);
    feed(g, 3, FAST_FRAMES * 20, AT_60);
    expect(g.scale).toBe(1.6);
  });

  it("drops to the base at once when a frame takes several times what it may", () => {
    const g = governor(1, 1.6);
    expect(feed(g, 50, SLOW_FRAMES, AT_60)).toBe(1);
    expect(g.scale).toBe(1);
  });

  it("stops a T2 canvas with edges at the base before it goes below", () => {
    const g = governor(MIN_SCALE, 1.1);
    feed(g, 30, SLOW_FRAMES * 10);
    expect(g.scale).toBe(1);
    feed(g, 50, SLOW_FRAMES);
    expect(g.scale).toBe(0.85);
  });

  it("follows a new size: full stays full, and a canvas at its base stays there", () => {
    const full = governor(1, 1.6);
    full.limit(1, 1.2);
    expect(full.scale).toBe(1.2);
    const slow = governor(1, 1.6);
    feed(slow, 50, SLOW_FRAMES * 5);
    slow.limit(1, 2);
    expect(slow.scale).toBe(1);
  });
});
