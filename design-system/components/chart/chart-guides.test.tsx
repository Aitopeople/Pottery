import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { chartThreshold } from "@/components/ui/chart-scale";
import { ChartScaleLegend } from "@/components/ui/chart-scale-legend";

it("shares threshold boundaries with a key and keeps missing data separate", () => {
  const stops = ["cold", "normal", "warm"];
  const scale = chartThreshold([0, 10], stops, "unknown");
  expect([-1, 0, 9, 10, null, Infinity].map(scale)).toEqual(["cold", "normal", "normal", "warm", "unknown", "unknown"]);
  expect(() => chartThreshold([3, 3], stops, "?")).toThrow();
  render(<ChartScaleLegend label="°C" stops={[-1, 0, 10]} format={scale} />);
  expect(screen.getByRole("list", { name: "°C" }).textContent).toBe("coldnormalwarm");
});
