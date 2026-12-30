import { useChartVisibility } from "@/components/ui/chart-visibility";
import { useChartDrill } from "@/components/ui/chart-drill";
import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useChartRange } from "@/components/ui/chart-range";
import { useChartFocus } from "@/components/ui/chart-focus";
import { useChartMultiSelection } from "@/components/ui/chart-multi";

it("maps inclusive brush indices to a keyed window without feedback", () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useChartRange(["a", "b", "c", "d"], { onChange }));
  act(() => result.current.brush!.onChange({ startIndex: 1, endIndex: 2 }));
  expect(result.current.keys).toEqual(["b", "c"]);
  expect(result.current.end).toBe(3);
  act(() => result.current.brush!.onChange({ startIndex: 1, endIndex: 2 }));
  expect(onChange).toHaveBeenCalledTimes(1);
  act(() => result.current.brush!.onChange({ startIndex: 0, endIndex: 3 }));
  expect(result.current.range).toBeNull();
});

it("keeps pinned and highlighted identities separate across series", () => {
  const { result } = renderHook(() => useChartFocus());
  act(() => {
    result.current.pin({ key: "jan", series: "a" });
    result.current.highlight({ key: "jan", series: "b" });
  });
  expect(result.current.active?.series).toBe("a");
  act(() => result.current.pin(null));
  expect(result.current.active?.series).toBe("b");
});

it("restores multiple selected keys after filtering until explicitly cleared", () => {
  const { result, rerender } = renderHook((keys: string[]) => useChartMultiSelection(keys), { initialProps: ["a", "b", "c"] });
  act(() => result.current.replace(["a", "b", "unknown"]));
  rerender(["c", "a"]);
  act(() => result.current.toggle("c"));
  rerender(["b", "a", "c"]);
  expect(result.current.selected).toEqual(["b", "a", "c"]);
  act(() => result.current.clear());
  expect(result.current.selected).toEqual([]);
});

it("navigates sibling IDs independently of repeated labels and returns to the parent", () => {
  type Node = { id: string; name: string; children?: Node[] };
  const root: Node = { id: "root", name: "All", children: ["a", "b"].map(id => ({
    id, name: "Same", children: [{ id: "x", name: "Leaf" }],
  })) };
  const { result } = renderHook(() => useChartDrill(root));
  act(() => result.current.enter("b"));
  expect(result.current.node.id).toBe("b");
  act(() => result.current.enter("x"));
  expect(result.current.path).toEqual(["b"]);
  act(() => result.current.up());
  expect(result.current.node).toBe(root);
});

it("composes multiple selection, visibility and range changes in a single event", () => {
  const keys = ["a", "b", "c", "d", "e"];
  const changes = vi.fn();
  const { result } = renderHook(() => ({
    picks: useChartMultiSelection(keys, { onChange: changes }),
    series: useChartVisibility(keys),
    range: useChartRange(keys),
    tree: useChartDrill({ id: "r", children: [{ id: "a", children: [{ id: "b" }] }] }),
  }), { reactStrictMode: true });
  act(() => {
    const { picks, series, range, tree } = result.current;
    picks.toggle("b"); picks.toggle("c");
    series.activate("b"); series.activate("c");
    range.setRange(["a", "c"]); range.pan(1); range.pan(1);
    tree.enter("a"); tree.up();
  });
  expect(result.current.picks.selected).toEqual(["b", "c"]);
  expect(changes.mock.calls).toEqual([[["b"]], [["b", "c"]]]);
  expect(result.current.series.hiddenKeys).toEqual(["b", "c"]);
  expect(result.current.range.keys).toEqual(["c", "d", "e"]);
  expect(result.current.tree.path).toEqual([]);
  act(() => { result.current.picks.toggle("a"); result.current.picks.toggle("a"); });
  expect(result.current.picks.selected).toEqual(["b", "c"]);
});

it("composes controlled requests without retaining a declined change", async () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useChartMultiSelection(["a", "b"], { selected: [], onChange }));
  act(() => { result.current.toggle("a"); result.current.toggle("b"); });
  expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
  expect(result.current.selected).toEqual([]);
  await Promise.resolve();
  act(() => result.current.toggle("b"));
  expect(onChange).toHaveBeenLastCalledWith(["b"]);
});
