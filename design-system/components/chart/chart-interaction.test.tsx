import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { chartSeries } from "@/components/ui/chart-series";
import { ChartLegend } from "@/components/ui/chart-legend";
import { useChartSelection } from "@/components/ui/chart-selection";
import { useChartVisibility } from "@/components/ui/chart-visibility";
import { useChartRange } from "@/components/ui/chart-range";
import { ChartState } from "@/components/ui/chart-state";

it("keeps focus emphasis separate from toggling and isolation", async () => {
  const user = userEvent.setup();
  const series = chartSeries([{ key: "a", label: "First" }, { key: "b", label: "Second" }]);
  function Legend() {
    const v = useChartVisibility(["a", "b"]);
    return <><ChartLegend series={series} onActivate={v.activate} onHighlight={v.highlight} hiddenKeys={v.hiddenKeys} />
      <output>{v.highlighted}</output></>;
  }
  render(<Legend />);
  await user.tab();
  expect(screen.getByRole("status").textContent).toBe("a");
  await user.keyboard(" ");
  expect(screen.getByRole("button", { name: "First" }).getAttribute("aria-pressed")).toBe("false");
  await user.tab();
  expect(screen.getByRole("status").textContent).toBe("b");
  const v = renderHook(() => useChartVisibility(["a", "b"], { mode: "isolate" })).result;
  act(() => v.current.activate("b"));
  expect(v.current.visible).toEqual(["b"]);
  act(() => v.current.activate("b"));
  expect(v.current.visible).toEqual(["a", "b"]);
});

it("shares a keyed window and selection across reordered or filtered rows", () => {
  const keys = ["a", "b", "c", "d", "e", "f"];
  const { result, rerender } = renderHook((ids: string[]) => {
    const window = useChartRange(ids);
    const selection = useChartSelection(window.keys);
    return { window, selection };
  }, { initialProps: keys });
  act(() => { result.current.selection.select("c"); result.current.window.zoom(2, "c"); });
  expect(result.current.window.keys).toEqual(["b", "c", "d"]);
  rerender([...keys].reverse());
  expect(result.current.selection.selected).toBe("c");
  expect(result.current.window.keys).toEqual(["d", "c", "b"]);
  rerender(["a", "f"]);
  expect(result.current.selection.selected).toBeNull();
  expect(result.current.window.keys).toEqual(["a", "f"]);
  rerender(keys);
  expect(result.current.selection.selected).toBe("c");
  act(() => result.current.window.pan(20));
  expect(result.current.window.keys).toEqual(["d", "e", "f"]);
  act(() => result.current.window.reset());
  expect(result.current.window.keys).toEqual(keys);
  const onChange = vi.fn();
  const controlled = renderHook(() => useChartSelection(keys, { selected: "a", onChange })).result;
  act(() => controlled.current.select("b"));
  expect(onChange).toHaveBeenCalledWith("b");
  expect(controlled.current.selected).toBe("a");
});

it("reserves the plot while loading and exposes caller recovery", async () => {
  const retry = vi.fn();
  const show = (state: "loading" | "error" | "empty" | "ready") => <ChartState state={state}
    loading="Wait" empty="No matches" error={<button onClick={retry}>Retry</button>}>Plot</ChartState>;
  const { rerender } = render(show("loading"));
  expect(screen.getByRole("status").style.minHeight).toBe("240px");
  rerender(show("empty"));
  expect(screen.getByRole("status").textContent).toBe("No matches");
  rerender(show("error"));
  await userEvent.click(screen.getByRole("button"));
  expect(retry).toHaveBeenCalledTimes(1);
  rerender(show("ready"));
  expect(screen.getByText("Plot")).toBeTruthy();
});
