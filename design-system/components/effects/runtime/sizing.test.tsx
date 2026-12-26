import { describe, expect, it, vi } from "vitest";
import type { EffectDefinition, LayerNode } from "./peers";
import {
  type MeasuredSize,
  BUDGET_COARSE,
  BUDGET_FINE,
  DETAIL_COARSE,
  DETAIL_FINE,
  DETAIL_MAX_SIDE,
  DPR_EDGES,
  MAX_SIDE,
  PixelBudget,
  budgetScale,
  desiredPixels,
  detailBudget,
  dprCap,
  fitRatio,
  pageBudget,
  passSize,
  sizeAt,
} from "./sizing";

/** The fields a definition has that these tests do not read. */
const blank = { description: { en: "", ko: "" }, glsl: "", uses: [], mood: [], extra: {} };

const node = (kind: EffectDefinition["kind"], children?: LayerNode[]): LayerNode => ({
  id: kind,
  effect: { ...blank, name: kind, kind, tier: "T1", props: {} },
  props: {},
  common: { blend: "normal", opacity: 1, visible: true },
  children,
});

const fit = (m: MeasuredSize, cap: number, scale = 1, maxSide?: number) => sizeAt(m, fitRatio(m, cap, scale, maxSide));

describe("DPR cap", () => {
  it("is 1.5 for fields and 2 when a layer draws edges, nested or not", () => {
    expect(dprCap([node("generator"), node("pointwise")])).toBe(1.5);
    expect(dprCap([node("generator"), node("shape")])).toBe(2);
    expect(dprCap([node("generator", [node("shape")])])).toBe(2);
  });

  it("applies to device pixels when the browser reports them, else to devicePixelRatio", () => {
    expect(fit({ cssWidth: 1000, cssHeight: 500, dpr: 3 }, 1.5)).toEqual({
      width: 1500,
      height: 750,
      pixelRatio: 1.5,
    });
    // A 1.25× zoom reported in device pixels is under the cap and kept exactly.
    expect(fit({ cssWidth: 800, cssHeight: 400, deviceWidth: 1000, deviceHeight: 500, dpr: 1.25 }, 2)).toMatchObject({
      width: 1000,
      height: 500,
    });
  });
});

describe("pixel budget", () => {
  it("is 2.4 M on a fine pointer and 1.2 M on a coarse pointer or with saveData", () => {
    expect(pageBudget({ coarse: false, saveData: false })).toBe(BUDGET_FINE);
    expect(pageBudget({ coarse: true, saveData: false })).toBe(BUDGET_COARSE);
    expect(pageBudget({ coarse: false, saveData: true })).toBe(BUDGET_COARSE);
  });

  it("scales by the square root of the ratio above the budget", () => {
    expect(budgetScale(2_000_000, BUDGET_FINE)).toBe(1);
    expect(budgetScale(4 * BUDGET_COARSE, BUDGET_COARSE)).toBe(0.5);
    const m = { cssWidth: 1920, cssHeight: 1200, dpr: 2 };
    const want = desiredPixels(m, 1.5);
    const s = fit(m, 1.5, budgetScale(want, BUDGET_FINE));
    expect(s.width * s.height).toBeLessThanOrEqual(BUDGET_FINE * 1.01);
  });

  it("shares one scale across every canvas holding a context and tells the others when it changes", () => {
    const budget = new PixelBudget(() => 1_000_000);
    const a = {};
    const b = {};
    const onA = vi.fn();
    expect(budget.set(a, 500_000, onA)).toBe(1);
    expect(budget.set(b, 1_500_000, () => {})).toBeCloseTo(Math.sqrt(0.5));
    expect(onA).toHaveBeenCalledWith(Math.sqrt(0.5));
    budget.remove(b);
    expect(budget.current).toBe(1);
    expect(onA).toHaveBeenLastCalledWith(1);
  });

  it("keeps the longest side at 2400 or less", () => {
    const s = fit({ cssWidth: 3000, cssHeight: 1000, dpr: 2 }, 2);
    expect(Math.max(s.width, s.height)).toBe(MAX_SIDE);
    expect(s.height).toBe(800);
  });

  it("sizes passes by their scale", () => {
    const s = sizeAt({ cssWidth: 1000, cssHeight: 500, dpr: 1 }, 0.5);
    expect(s).toEqual({ width: 500, height: 250, pixelRatio: 0.5 });
    expect(passSize(s, 0.35)).toEqual([175, 88]);
    expect(passSize({ width: 1, height: 1, pixelRatio: 1 }, 0.35)).toEqual([1, 1]);
  });

  it("renders nothing for an element with no size", () => {
    expect(fit({ cssWidth: 0, cssHeight: 300, dpr: 1 }, 1.5).width).toBe(0);
  });
});

describe("detail: canvases with edges", () => {
  const full = (m: MeasuredSize, env = { coarse: false, saveData: false }) =>
    fit(m, DPR_EDGES, budgetScale(desiredPixels(m, DPR_EDGES), detailBudget(env)), DETAIL_MAX_SIDE);

  it("has a budget of its own: a 4K screen, 3 M on a coarse pointer, nothing extra with saveData", () => {
    expect(detailBudget({ coarse: false, saveData: false })).toBe(DETAIL_FINE);
    expect(detailBudget({ coarse: true, saveData: false })).toBe(DETAIL_COARSE);
    expect(detailBudget({ coarse: true, saveData: true })).toBe(BUDGET_COARSE);
  });

  it("covers a 14-inch laptop's 3024×1964 and a 4K screen pixel for pixel", () => {
    expect(full({ cssWidth: 1512, cssHeight: 982, deviceWidth: 3024, deviceHeight: 1964, dpr: 2 })).toEqual({ width: 3024, height: 1964, pixelRatio: 2 });
    expect(full({ cssWidth: 1920, cssHeight: 1080, dpr: 2 })).toMatchObject({ width: 3840, height: 2160 });
  });

  it("takes the device's own height, which the ratio of a fractional box can miss by one", () => {
    // 700.4 px at DPR 2 is 1400.8; the browser snapped it to 1400.
    expect(sizeAt({ cssWidth: 1000, cssHeight: 700.4, deviceWidth: 2000, deviceHeight: 1400, dpr: 2 }, 2)).toMatchObject({ width: 2000, height: 1400 });
  });

  it("scales down past its budget", () => {
    const s = full({ cssWidth: 2560, cssHeight: 1440, dpr: 2 });
    expect(s.width * s.height).toBeLessThanOrEqual(DETAIL_FINE * 1.01);
    expect(s.pixelRatio).toBeCloseTo(1.5);
  });
});
