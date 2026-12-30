import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { ChartFrame } from "@/components/ui/chart-frame";
import { ChartTooltip } from "@/components/ui/chart-tooltip";
import { ChartLegend } from "@/components/ui/chart-legend";
import { chartSeries } from "@/components/ui/chart-series";

const series = chartSeries([{ key: "calls", label: "Calls" }, { key: "errors", label: "Errors", dash: "5 3" }]);

it("allows keyboard emphasis without requiring a visibility toggle", async () => {
  const highlight = vi.fn();
  render(<ChartLegend series={series} onHighlight={highlight} />);
  await userEvent.tab();
  expect(highlight).toHaveBeenLastCalledWith("calls");
  expect(screen.queryByRole("button")).toBeNull();
});

it("reads the plotted row even when two months share a label", () => {
  const rows = [{ label: "Jan", calls: 13, errors: 2 }, { label: "Jan", calls: 0, errors: null }];
  const tip = (index: string) => <ChartTooltip rows={rows} series={series} active activeIndex={index}
    label={row => row.label} missing="Unavailable" />;
  const { rerender } = render(tip("1"));
  expect(screen.getByRole("status", { name: "Jan" }).textContent).toBe("JanCalls0ErrorsUnavailable");
  rerender(tip("2"));
  expect(screen.queryByRole("status")).toBeNull();
});

it("places optional labels around the plot without creating inactive buttons", () => {
  const view = (placement: "top" | "bottom") => <ChartFrame placement={placement}
    heading={<h2>Usage</h2>} legend={<ChartLegend series={series} />} footer="Source">Plot</ChartFrame>;
  const { container, rerender } = render(view("top"));
  expect(container.textContent).toBe("UsageCallsErrorsPlotSource");
  expect(screen.queryByRole("button")).toBeNull();
  rerender(view("bottom"));
  expect(container.textContent).toBe("UsagePlotCallsErrorsSource");
});
