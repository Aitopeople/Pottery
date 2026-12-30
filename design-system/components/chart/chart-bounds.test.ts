import { expect, it } from "vitest";
import { chartInterval, chartPercent } from "@/components/ui/chart-parts";

it("normalizes complete positive totals and keeps invalid intervals missing", () => {
  expect(chartPercent([1, 0, 3])).toEqual([25, 0, 75]);
  for (const values of [[null, 9], [0, 0], [-1, 3], [4, Infinity]]) expect(chartPercent(values)).toEqual([null, null]);
  expect(chartInterval(-1, 0)).toEqual([-1, 0]);
  expect(chartInterval(0, 0)).toEqual([0, 0]);
  expect(chartInterval(14, 8)).toBeNull();
  expect(chartInterval(0, null)).toBeNull();
});
