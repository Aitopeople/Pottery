import { describe, expect, it } from "vitest";
import { COMMON_EASINGS, normalizeBezier, parseBezier, parseDuration } from "./motion.ts";

describe("motion values", () => {
  it("reads durations in ms or s", () => {
    expect(parseDuration("150ms")).toBe(150);
    expect(parseDuration(" 0.2s ")).toBe(200);
    expect(parseDuration("fast")).toBeUndefined();
    expect(parseDuration("-10ms")).toBeUndefined();
  });

  it("accepts cubic-bezier curves CSS accepts, overshooting y included", () => {
    expect(parseBezier("cubic-bezier(0.23, 1, 0.32, 1)")).toEqual([0.23, 1, 0.32, 1]);
    expect(parseBezier("cubic-bezier(.34,1.56,.64,1)")).toEqual([0.34, 1.56, 0.64, 1]);
    expect(parseBezier("CUBIC-BEZIER( 0 , -0.5 , 1 , 1.5 )")).toEqual([0, -0.5, 1, 1.5]);
  });

  it("rejects text that is not a curve or whose x values leave 0–1", () => {
    for (const bad of ["ease-out", "cubic-bezier(0.2, 0, 0)", "cubic-bezier(1.2, 0, 0, 1)", "cubic-bezier(0.2, 0, -0.1, 1)", "cubic-bezier(a, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1) x"]) {
      expect(parseBezier(bad), bad).toBeUndefined();
    }
  });

  it("spells equal curves the same way", () => {
    expect(normalizeBezier("cubic-bezier(.2,0,0,1)")).toBe("cubic-bezier(0.2, 0, 0, 1)");
    expect(normalizeBezier("nope")).toBeUndefined();
    for (const e of COMMON_EASINGS) expect(normalizeBezier(e.value)).toBe(e.value);
  });
});
