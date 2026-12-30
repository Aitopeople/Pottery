import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { ChartContainer } from "@/components/ui/chart";
import { ChartTooltip } from "@/components/ui/chart-tooltip";
import { chartValue } from "@/components/ui/chart-series";

it("keeps native sizing, user styles and the responsive container ref independent", () => {
  const ref = createRef<HTMLDivElement>();
  const { container, rerender } = render(<ChartContainer responsive={{ ref, id: "target", minWidth: 32 }}>
    <svg />
  </ChartContainer>);
  expect(ref.current?.id).toBe("target");
  expect(ref.current?.style.minWidth).toBe("32px");
  rerender(<ChartContainer responsive={false} unstyled><svg width={144} /></ChartContainer>);
  expect(container.querySelector("figure > svg")?.getAttribute("width")).toBe("144");
  expect(container.querySelector("figure")?.className).not.toContain("fill-fg-subtle");
  expect(ref.current).toBeNull();
});

it("resolves item identity without coercing a hierarchy or link to a row index", () => {
  const resolve = vi.fn(() => ({ name: "Books / Travel", items: [{ key: "current", label: "Now", value: 0 }] }));
  const { rerender } = render(<ChartTooltip active={false} resolve={resolve} />);
  expect(resolve).not.toHaveBeenCalled();
  rerender(<ChartTooltip active resolve={resolve} />);
  expect(screen.getByRole("status").textContent).toBe("Books / TravelNow0");
  rerender(<ChartTooltip active resolve={() => null} fallback="Unknown path" />);
  expect(screen.getByText("Unknown path")).toBeTruthy();
  rerender(<ChartTooltip active activeIndex="node-1" label={() => "Wrong"} rows={[{}]} series={[]} />);
  expect(screen.queryByRole("status")).toBeNull();
});

it("preserves both interval bounds and applies the unit once", () => {
  const s = { key: "band", label: "Interval", color: "red", unit: "°C" };
  expect(chartValue(s, [0, 5])).toBe("0–5 °C");
  for (const pair of [[3, 2], [null, 5], [1, Infinity], [3]]) expect(chartValue(s, pair)).toBe("—");
});

it("reads the original tooltip row after brush zoom and pan", () => {
  const rows = ["A", "B", "C", "D", "E"].map(id => ({ id }));
  const props = { rows, active: true, activeIndex: "1", label: (r: typeof rows[number]) => r.id, series: [] };
  const { rerender } = render(<ChartTooltip {...props} payload={[{ payload: rows[2] }]} />);
  expect(screen.getByRole("status", { name: "C" })).toBeTruthy();
  rerender(<ChartTooltip {...props} rowKey="id" payload={[{ payload: { id: "D" } }]} />);
  expect(screen.getByRole("status", { name: "D" })).toBeTruthy();
  rerender(<ChartTooltip {...props} range={{ start: 2, end: 5 }} />);
  expect(screen.getByRole("status", { name: "D" })).toBeTruthy();
  rerender(<ChartTooltip {...props} rowKey="id" payload={[{ payload: { id: "missing" } }]} />);
  expect(screen.queryByRole("status")).toBeNull();
});

it("keeps the same focused plot when alternative content appears or disappears", () => {
  const view = (withValues: boolean) => <ChartContainer responsive={false}
    alternative={withValues ? { label: "Values", content: "A 1" } : undefined}>
    <svg tabIndex={0} aria-label="First" />
    {withValues && <svg aria-label="Second" />}
  </ChartContainer>;
  const { rerender } = render(view(false));
  const first = screen.getByLabelText("First");
  first.focus();
  rerender(view(true));
  expect(document.activeElement).toBe(first);
  expect(screen.getByLabelText("Second")).toBeTruthy();
  rerender(view(false));
  expect(document.activeElement).toBe(first);
});

it("restores keyboard focus across a sizing owner change", () => {
  const view = (native: boolean) => <ChartContainer responsive={native ? false : { width: 360, height: 180 }}>
    <svg tabIndex={0} aria-label="Plot" />
  </ChartContainer>;
  const { rerender } = render(view(true));
  screen.getByLabelText("Plot").focus();
  rerender(view(false));
  expect(document.activeElement).toBe(screen.getByLabelText("Plot"));
  rerender(view(true));
  expect(document.activeElement).toBe(screen.getByLabelText("Plot"));
});
