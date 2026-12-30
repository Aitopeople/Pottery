import { expect, it } from "vitest";
import { chartSeries, chartValue } from "@/components/ui/chart-series";

it("keeps keyed colors and units while distinguishing zero from missing values", () => {
  const series = chartSeries([{ key: "v", label: "Visits", unit: "people", format: n => n.toFixed(1) },
    { key: "p", label: "Paid", color: "purple" }], ["teal"]);
  expect(series.slice().reverse().map(s => [s.key, s.color])).toEqual([["p", "purple"], ["v", "teal"]]);
  expect(chartValue(series[0], 0)).toBe("0.0 people");
  for (const v of [null, undefined, NaN, Infinity]) expect(chartValue(series[0], v, "missing")).toBe("missing");
  expect(() => chartSeries([series[0], series[0]])).toThrow(/Duplicate/);
});
