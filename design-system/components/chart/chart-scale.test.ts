import { expect, it } from "vitest";
import { chartScale, chartShare } from "@/components/ui/chart-scale";

it("preserves a diverging midpoint and tiny shares without inventing a total", () => {
  const color = chartScale([-10, 0, 2], ["cold", "base", "hot"], "unknown");
  expect([-30, 0, 3, null].map(color)).toEqual(["cold", "base", "hot", "unknown"]);
  expect(chartScale([1, 1], ["a", "b", "c"])(1)).toBe("b");
  expect(() => chartScale([2, 1], ["a"])).toThrow();
  expect(chartShare(1, 5000)).toBe(0.0002);
  expect(chartShare(0, 10)).toBe(0);
  expect(chartShare(0, 0)).toBeNull();
});
