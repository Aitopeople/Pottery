import { afterEach, describe, expect, it } from "vitest";
import { STILL_PATH_MAX, STILL_POINTER_REST_MS, stillPointer, stillRequest } from "./probe";

afterEach(() => {
  delete window.__POTTERY_STILL__;
});

describe("the still verify asks for", () => {
  it("is absent unless window.__POTTERY_STILL__ is set, and has no pointer unless it gives one", () => {
    expect(stillRequest()).toBeNull();
    window.__POTTERY_STILL__ = { frame: 1200, progress: 0.5 };
    expect(stillRequest()).toEqual({ frame: 1200, progress: 0.5, pointer: null });
    window.__POTTERY_STILL__ = {};
    expect(stillRequest()).toEqual({ frame: 0, progress: 0, pointer: null });
  });

  it("reads one position as a path of one point after a second's rest", () => {
    window.__POTTERY_STILL__ = { frame: 0, progress: 0, pointer: [0.25, 0.7] };
    expect(stillRequest()!.pointer).toEqual({ path: [[0.25, 0.7]], stepMs: STILL_POINTER_REST_MS });
  });

  it("reads a path with its step, keeps the newest points of a long one, and drops what is not a point", () => {
    expect(stillPointer({ path: [[0.2, 0.5], [0.8, 0.5]], stepMs: 16 })).toEqual({ path: [[0.2, 0.5], [0.8, 0.5]], stepMs: 16 });
    const long = Array.from({ length: 100 }, (_, i) => [i / 100, 0.5] as [number, number]);
    const kept = stillPointer({ path: long, stepMs: 16 })!;
    expect(kept.path).toHaveLength(STILL_PATH_MAX);
    expect(kept.path.at(-1)).toEqual([0.99, 0.5]);
    expect(stillPointer({ path: [[0.1, 0.1], [Number.NaN, 0], "x", [1]], stepMs: 16 } as never)!.path).toEqual([[0.1, 0.1]]);
    // A step that is missing or not positive falls back to a 60 fps frame.
    expect(stillPointer({ path: [[0.1, 0.1]], stepMs: 0 })!.stepMs).toBeCloseTo(1000 / 60);
  });

  it("treats anything else as no pointer", () => {
    for (const bad of [undefined, null, [0.5], [0.5, "a"], { path: [] }, { path: "x" }, "0.5,0.5", 3]) expect(stillPointer(bad as never), JSON.stringify(bad)).toBeNull();
  });
});
