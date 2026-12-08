import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { latestRequest, type Schedule } from "./latest.ts";

const FRAME = 16;
const frame: Schedule = (callback) => {
  const id = setTimeout(callback, FRAME);
  return () => clearTimeout(id);
};

/** A server that answers each request after `latency` ms, recording what it was sent. */
function server(latency: number) {
  const sent: number[] = [];
  const aborted: number[] = [];
  const run = (value: number, signal: AbortSignal) => {
    sent.push(value);
    signal.addEventListener("abort", () => aborted.push(value));
    return new Promise<number>((resolve) => setTimeout(() => resolve(value), latency));
  };
  return { sent, aborted, run };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("latestRequest", () => {
  it("follows a fast drag at the server's pace and always sends the last value", async () => {
    const api = server(40);
    const results: number[] = [];
    const latest = latestRequest({ run: api.run, onResult: (r) => results.push(r), onError: () => undefined, schedule: frame });
    // One second of pointer moves, one per frame, then release.
    for (let i = 1; i <= 60; i++) {
      latest.push(i);
      await vi.advanceTimersByTimeAsync(FRAME);
    }
    await vi.runAllTimersAsync();
    // One request at a time: far fewer than the 60 moves, but the preview updated during the drag.
    expect(api.sent.length).toBeLessThanOrEqual(Math.ceil((60 * FRAME) / 40) + 1);
    expect(api.sent.length).toBeGreaterThan(5);
    expect(results.filter((r) => r < 60).length).toBeGreaterThan(5);
    expect(api.sent.at(-1)).toBe(60);
    expect(results.at(-1)).toBe(60);
  });

  it("sends at most one request per frame even when the server is fast", async () => {
    const api = server(1);
    const latest = latestRequest({ run: api.run, onResult: () => undefined, onError: () => undefined, schedule: frame });
    // Ten moves inside one frame.
    for (let i = 1; i <= 10; i++) latest.push(i);
    await vi.runAllTimersAsync();
    expect(api.sent).toEqual([10]);
  });

  it("sends the value that arrived while a request was out once it answers", async () => {
    const api = server(100);
    const results: number[] = [];
    const latest = latestRequest({ run: api.run, onResult: (r) => results.push(r), onError: () => undefined, schedule: frame });
    latest.push(1);
    await vi.advanceTimersByTimeAsync(FRAME);
    latest.push(2);
    latest.push(3);
    await vi.runAllTimersAsync();
    expect(api.sent).toEqual([1, 3]);
    expect(results).toEqual([1, 3]);
  });

  it("aborts the request out and drops its answer on cancel", async () => {
    const api = server(50);
    const results: number[] = [];
    const latest = latestRequest({ run: api.run, onResult: (r) => results.push(r), onError: () => undefined, schedule: frame });
    latest.push(1);
    await vi.advanceTimersByTimeAsync(FRAME);
    latest.push(2);
    latest.cancel();
    await vi.runAllTimersAsync();
    expect(api.aborted).toEqual([1]);
    expect(results).toEqual([]);
    // Usable again afterwards.
    latest.push(4);
    await vi.runAllTimersAsync();
    expect(results).toEqual([4]);
  });

  it("still sends from a page that gets no animation frames", async () => {
    // A hidden tab: frames never come.
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => undefined);
    try {
      const api = server(5);
      const latest = latestRequest({ run: api.run, onResult: () => undefined, onError: () => undefined });
      latest.push(1);
      latest.push(2);
      await vi.advanceTimersByTimeAsync(150);
      expect(api.sent).toEqual([2]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("reports errors, except from an aborted request", async () => {
    const errors: string[] = [];
    const latest = latestRequest<number, number>({
      run: (v, signal) =>
        new Promise((_, reject) => {
          const timer = setTimeout(() => reject(new Error(`bad ${v}`)), 10);
          signal.addEventListener("abort", () => {
            clearTimeout(timer);
            reject(new DOMException("aborted", "AbortError"));
          });
        }),
      onResult: () => undefined,
      onError: (e) => errors.push(e.message),
      schedule: frame,
    });
    latest.push(1);
    await vi.runAllTimersAsync();
    latest.push(2);
    await vi.advanceTimersByTimeAsync(FRAME);
    latest.cancel();
    await vi.runAllTimersAsync();
    expect(errors).toEqual(["bad 1"]);
  });
});
