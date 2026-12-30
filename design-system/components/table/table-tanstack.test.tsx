import { render, screen, renderHook, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, expect, it } from "vitest";
import { Table } from "./table";
import { tanStackModel, tableFeatures, useTable } from "./table-tanstack";
import { globalSearch } from "./table-globalFiltering";
import { columnFilters } from "./table-filtering";
import { rowPages } from "./table-pagination";
import { facets } from "./table-faceting";
import { groups } from "./table-grouping";
import { aggregates } from "./table-aggregation";
import { stockFeatures } from "@tanstack/react-table";
import { visibleColumns } from "./table-visibility";
import { columnOrder } from "./table-columnOrdering";
import { columnSizes } from "./table-columnSizing";
import { columnResize } from "./table-resizing";
import { pinnedColumns } from "./table-columnPinning";
import { pinnedRows } from "./table-rowPinning";
import { cellRanges } from "./table-cellSelection";
import { cellSpans } from "./table-cellSpanning";
import { rowSort } from "./table-rowSorting";
import { matchingPage, rowSelect } from "./table-rowSelection";
import { rowExpand } from "./table-rowExpanding";
import { editing } from "./table-editing";
import { feedback } from "./table-feedback";
import { expansion } from "./table-expansion";
import { details } from "./table-details";
import { virtualRows } from "./table-virtual";
import { EmployeeDirectory } from "./table.stories";

const data = [{ name: "Ada", team: "A", hours: 4 }, { name: "Ben", team: "A", hours: 2 }, { name: "Cam", team: "B", hours: 8 }];
const columns = [{ accessorKey: "name", header: "Name" }, { accessorKey: "team", header: "Team" }, { accessorKey: "hours", header: "Hours" }];
const fields = { data, columns, getRowId: (person: typeof data[number]) => person.name };
const filters = tableFeatures({ ...globalSearch(), ...facets(), ...rowPages() });

// Only hard prerequisites may accompany an isolated preset. Rendering also
// catches optional prototype calls accidentally made by the default layout.
const standalone = {
  columnFilters, globalSearch, rowPages, facets, groups, aggregates, visibleColumns,
  columnOrder, columnSizes, columnResize, pinnedColumns, pinnedRows, cellRanges,
  cellSpans, rowSort, rowSelect, rowExpand,
};
it.each(Object.entries(standalone))("renders %s in isolation", (name, preset) => {
  const features = tableFeatures(preset());
  const prerequisites = ["globalSearch", "columnResize", "pinnedColumns"].includes(name) ? 1 : 0;
  expect(Object.keys(features).filter(key => key.endsWith("Feature"))).toHaveLength(1 + prerequisites);
  function Isolated() {
    const table = useTable({ ...fields, features });
    return <Table model={tanStackModel(table)} />;
  }
  render(<Isolated />);
  expect(screen.getAllByRole("cell")).toHaveLength(9);
});

it("resets the directory page and updates status counts after division filtering", async () => {
  const user = userEvent.setup();
  render(EmployeeDirectory.render());
  expect(screen.getAllByRole("row")).toHaveLength(21);
  await user.click(screen.getByRole("button", { name: /Next page|다음 페이지/ }));
  expect(screen.queryByRole("searchbox")).toBeNull();
  expect(screen.queryByRole("combobox")).toBeNull();
  await user.click(screen.getByRole("button", { name: /Filters|필터/ }));
  const [division, status] = screen.getAllByRole("combobox");
  const engineering = Array.from((division as HTMLSelectElement).options).find(o => /Engineering|기술본부/.test(o.value))!;
  await user.selectOptions(division, engineering.value);
  expect(screen.getAllByRole("row")).toHaveLength(17);
  const remote = Array.from((status as HTMLSelectElement).options).find(o => /Remote|재택/.test(o.value))!;
  expect(remote.textContent).toContain("(6)");
  await user.selectOptions(status, remote.value);
  expect(screen.getAllByRole("row")).toHaveLength(7);
  const search = screen.getByRole("button", { name: /Search employees|임직원 검색/ });
  await user.click(search);
  expect(document.activeElement).toBe(screen.getByRole("searchbox"));
  expect(screen.getByText(/Engineering · Remote|기술본부 · 재택/)).toBeDefined();
  await user.type(screen.getByRole("searchbox"), "zzz");
  expect(screen.queryByRole("table")).toBeNull();
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(search);
  expect(screen.getByText(/zzz ·/)).toBeDefined();
  await user.click(screen.getByRole("button", { name: /Clear all|조건 초기화/ }));
  expect(screen.getAllByRole("row")).toHaveLength(21);
});

it("passes the exact live engine to the custom layout", () => {
  const { result } = renderHook(() => useTable({ ...fields, features: filters }));
  const table = result.current;
  render(<Table model={tanStackModel(table)}>{view => {
    expect(view).toBe(table);
    return <tbody><tr><td>{view.getRowCount()}</td></tr></tbody>;
  }}</Table>);
  expect(screen.getByRole("cell").textContent).toBe("3");
});

it("filters before pagination and keeps facets scoped to other columns", () => {
  const { result } = renderHook(() => useTable({ ...fields, features: filters,
    initialState: { pagination: { pageIndex: 0, pageSize: 1 } } }));
  const table = result.current;
  act(() => table.nextPage());
  expect(table.getRowModel().rows[0].id).toBe("Ben");
  act(() => { table.setPageIndex(0); table.getColumn("team")!.setFilterValue("A"); });
  expect(table.getPageCount()).toBe(2);
  expect(table.getColumn("hours")!.getFacetedMinMaxValues()).toEqual([2, 4]);
  expect(table.getColumn("team")!.getFacetedUniqueValues().get("B")).toBe(1);
  act(() => table.setGlobalFilter("ben"));
  expect(table.getRowModel().rows.map(r => r.id)).toEqual(["Ben"]);
  act(() => table.setGlobalFilter("missing"));
  expect(table.getRowCount()).toBe(0);
  act(() => { table.resetColumnFilters(); table.resetGlobalFilter(); });
  expect(table.getRowCount()).toBe(3);
});

it("leaves manually paginated and filtered data with its server", () => {
  const { result } = renderHook(() => useTable({ ...fields, features: filters, manualPagination: true,
    manualFiltering: true, rowCount: 81, initialState: { globalFilter: "missing", pagination: { pageIndex: 1, pageSize: 10 } } }));
  expect(result.current.getPageCount()).toBe(9);
  expect(result.current.getRowModel().rows.map(r => r.id)).toEqual(["Ada", "Ben", "Cam"]);
});

it("groups flat records and computes group and table aggregates", () => {
  const features = tableFeatures({ ...groups(), ...aggregates() });
  function Summary() {
    const table = useTable({ ...fields, features, initialState: { grouping: ["team"] } });
    return <><output>{table.getColumn("hours")!.getAggregationValue<number>()}</output><Table model={tanStackModel(table)} /></>;
  }
  render(<Summary />);
  expect(screen.getByRole("status").textContent).toBe("14");
  expect(screen.getByRole("cell", { name: "6" })).toBeDefined();
});

it("keeps cells aligned with pinned and reordered headers after hiding and resizing", async () => {
  const features = tableFeatures({ ...columnResize(), ...visibleColumns(), ...pinnedColumns(), ...columnOrder() });
  function Layout() {
    const table = useTable({ ...fields, features, initialState: {
      columnVisibility: { team: false }, columnOrder: ["name", "hours", "team"], columnPinning: { start: ["hours"], end: [] },
    } });
    return <Table model={tanStackModel(table)} />;
  }
  render(<Layout />);
  expect(screen.getAllByRole("columnheader").map(c => c.textContent)).toEqual(["Hours", "Name"]);
  expect(screen.getAllByRole("cell").slice(0, 2).map(c => c.textContent)).toEqual(["4", "Ada"]);
  const grip = screen.getByRole("separator", { name: /Hours/ });
  const width = Number(grip.getAttribute("aria-valuenow"));
  grip.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(Number(grip.getAttribute("aria-valuenow"))).toBe(width + 8);
});

it("extends a cell range with the keyboard and keeps focus", async () => {
  const features = tableFeatures(cellRanges());
  function Range() {
    const table = useTable({ ...fields, features });
    return <Table model={tanStackModel(table)} />;
  }
  render(<Range />);
  const [a,b] = screen.getAllByRole("cell");
  a.focus();
  await userEvent.keyboard(" {Shift>}{ArrowRight}{/Shift}");
  expect(document.activeElement).toBe(a);
  expect(screen.getAllByRole("cell").filter(c => c.hasAttribute("data-range-selected"))).toEqual([a,b]);
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(b);
  expect(a.hasAttribute("data-range-selected")).toBe(false);
});

it("omits covered cells for data driven row and column spans", () => {
  const features = tableFeatures(cellSpans());
  function Merged() {
    const table = useTable({ ...fields, features, columns: [
      { accessorKey: "team", spanRows: true },
      { accessorKey: "name", spanColumns: ({ row }) => row.original.team === "B" ? 2 : 1 },
      { accessorKey: "hours" },
    ] });
    return <Table model={tanStackModel(table)} />;
  }
  render(<Merged />);
  expect(screen.getByRole("cell", { name: "A" }).getAttribute("rowspan")).toBe("2");
  expect(screen.getByRole("cell", { name: "Cam" }).getAttribute("colspan")).toBe("2");
  expect(screen.queryByText("8")).toBeNull();
});

it("retains pinned regions and respects single selection and sort policy", async () => {
  const features = tableFeatures({ ...pinnedRows(), ...rowSort(), ...rowSelect() });
  function Pinned() {
    const table = useTable({ ...fields, features, enableMultiRowSelection: false, enableSortingRemoval: false,
      initialState: { rowPinning: { top: ["Ben"], bottom: ["Ada"] } } });
    return <>
      <button onClick={() => table.getColumn("hours")!.toggleSorting()}>Sort</button>
      {data.map(p => <button key={p.name} onClick={() => table.getRow(p.name)!.toggleSelected()}>{p.name}</button>)}
      <output>{table.getSelectedRowIds().join()}</output>
      <Table model={tanStackModel(table)} />
    </>;
  }
  render(<Pinned />);
  for (const name of ["Sort","Ada","Cam"]) await userEvent.click(screen.getByRole("button", { name }));
  expect(screen.getAllByRole("row").slice(1).map(r => r.firstChild?.textContent)).toEqual(["Ben","Cam","Ada"]);
  expect(screen.getByRole("status").textContent).toBe("Cam");
});

it("registers every stock feature and its row models without a runtime stock import", () => {
  const features = tableFeatures({
    ...globalSearch(), ...rowPages(), ...facets(), ...groups(), ...aggregates(), ...visibleColumns(),
    ...columnOrder(), ...columnSizes(), ...columnResize(), ...pinnedColumns(), ...pinnedRows(),
    ...cellRanges(), ...cellSpans(), ...rowSort(), ...rowSelect(), ...rowExpand(),
  });
  expect(Object.keys(features).filter(k => k.endsWith("Feature")).sort()).toEqual(Object.keys(stockFeatures).sort());
  const { result } = renderHook(() => useTable({ ...fields, features, initialState: { grouping: ["team"] } }));
  const table = result.current;
  expect(table.getRowModel().rows.length).toBe(2);
  act(() => table.toggleAllRowsExpanded(true));
  expect(table.getRowModel().rows.length).toBe(5);
  act(() => table.toggleAllRowsExpanded(false));
  expect(table.getRowModel().rows.length).toBe(2);
});

it("keeps the draft and detail with their record after sorting a windowed engine", async () => {
  const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(128);
  const width = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(44);
  try {
    const records = Array.from({ length: 1000 }, (_, i) => ({ name: "T" + i, team: "A", hours: i }));
    const features = tableFeatures({ ...rowSort(), ...pinnedRows(), ...globalSearch() });
    const save = vi.fn();
    function Sheet() {
      const table = useTable({ ...fields, data: records, features, initialState: { rowPinning: { top: [], bottom: ["T500"] } } });
      return <Table maxHeight={128} model={tanStackModel(table, {
        virtualRows: virtualRows(), editing: editing(), details: details<typeof data[number]>(row => "More " + row.name),
        columns: { hours: { edit: { value: r => String(r.hours), save } } },
      })} />;
    }
    const user = userEvent.setup();
    render(<Sheet />);
    await user.click(screen.getByLabelText("Details for T0"));
    await user.click(screen.getByLabelText("Edit Hours for T0"));
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "42");
    await user.click(screen.getByRole("button", { name: "Hours" }));
    const table = screen.getByRole("table");
    expect(table.getAttribute("aria-rowcount")).toBe("1002");
    expect(table.querySelectorAll("tr").length).toBeLessThan(32);
    expect(screen.getByText("T500").closest("tr")?.dataset.pin).toBe("bottom");
    expect(screen.getByText("T999").closest("tr")?.getAttribute("aria-rowindex")).toBe("2");
    expect(screen.getByText("More T0").closest("tr")?.previousElementSibling).toBe(input.closest("tr"));
    expect(screen.getByRole("textbox")).toBe(input);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(save).toHaveBeenCalledWith(records[0], "42");
  } finally { height.mockRestore(); width.mockRestore(); }
});

it("keeps native expansion separate from controlled details and protects grouped rows", async () => {
  const features = tableFeatures({ ...groups(), ...aggregates(), ...rowExpand() });
  const onChange = vi.fn();
  function Summary() {
    const engine = useTable({ ...fields, features, initialState: { grouping: ["team"], expanded: true } });
    return <Table model={tanStackModel(engine, {
      details: details<typeof data[number]>(row => "More " + row.name),
      expansion: expansion<typeof data[number]>({ value: ["Ada"], onChange, canExpand: row => row.team === "A" }),
      editing: editing(), columns: { hours: { edit: { value: r => String(r.hours), save: vi.fn() } } },
    })} />;
  }
  render(<Summary />);
  expect(screen.getAllByLabelText(/Edit Hours/)).toHaveLength(3);
  expect(screen.getAllByLabelText(/Details for/)).toHaveLength(2);
  await userEvent.click(screen.getByLabelText("Details for Ada"));
  expect(onChange).toHaveBeenCalledWith([]);
  expect(screen.getByText("More Ada")).toBeDefined();
});

it("splits a merged column at a panel and restores the original run", async () => {
  const features = tableFeatures(cellSpans());
  const merged = [{ accessorKey: "team", spanRows: true }, columns[0]!];
  function Merge() {
    const engine = useTable({ ...fields, features, columns: merged });
    return <Table model={tanStackModel(engine, { details: details(() => "Panel") })} />;
  }
  render(<Merge />);
  const toggle = screen.getByLabelText("Details for Ada");
  await userEvent.click(toggle);
  expect(screen.getAllByText("A")).toHaveLength(2);
  expect(screen.getByText("Panel").closest("td")?.colSpan).toBe(3);
  await userEvent.click(toggle);
  expect(screen.getByText("A").closest("td")?.rowSpan).toBe(2);
});

it("uses the engine's filtered page and shared loading and empty messages", async () => {
  function Filter({ loading }: { loading: boolean }) {
    const engine = useTable({ ...fields, features: filters, initialState: { pagination: { pageIndex: 1, pageSize: 1 } } });
    return <><button onClick={() => engine.setGlobalFilter("missing")}>Search</button>
      <Table model={tanStackModel(engine, { feedback: feedback({ empty: "No matches", loading, loadingRows: 2 }) })} /></>;
  }
  const view = render(<Filter loading />);
  expect(view.container.querySelectorAll("tr[data-loading]")).toHaveLength(2);
  view.rerender(<Filter loading={false} />);
  expect(screen.getByText("Ben")).toBeDefined();
  expect(screen.queryByText("Ada")).toBeNull();
  await userEvent.click(screen.getByText("Search"));
  expect(screen.getByText("No matches")).toBeDefined();
});

it("uses the same query exclusions with native selection without selecting other pages", () => {
  const features = tableFeatures(rowSelect());
  const scope = { queryKey: "active", value: { queryKey: "active", excluded: ["Ben", "Elsewhere"] }, onChange: vi.fn() };
  const page = matchingPage(["Ada", "Ben"], scope)!;
  const { result } = renderHook(() => useTable({ ...fields, features, state: { rowSelection: page.rowSelection },
    enableRowSelection: row => row.original.team === "A", onRowSelectionChange: page.onRowSelectionChange }));
  expect(result.current.getSelectedRowModel().rows.map(r => r.id)).toEqual(["Ada"]);
  act(() => result.current.getRow("Ben").toggleSelected());
  expect(scope.onChange).toHaveBeenCalledWith({ queryKey: "active", excluded: ["Elsewhere"] });
  expect(matchingPage(["Cam"], { ...scope, queryKey: "closed" })).toBeUndefined();
});

it("mounts the entire merge that crosses the edge of the virtual range", () => {
  const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(128);
  const width = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(44);
  try {
    const records = Array.from({ length: 1000 }, (_, i) => ({ name: "T" + i, team: "Team " + Math.floor(i / 20), hours: i }));
    const features = tableFeatures(cellSpans());
    const merged = [{ accessorKey: "team", spanRows: true }, columns[0]!];
    function Merge() {
      const engine = useTable({ ...fields, data: records, features, columns: merged });
      return <Table maxHeight={128} model={tanStackModel(engine, { virtualRows: virtualRows() })} />;
    }
    render(<Merge />);
    expect(screen.getByText("Team 0").closest("td")?.rowSpan).toBe(20);
    expect(screen.getByText("T19")).toBeDefined();
    expect(screen.queryByText("T20")).toBeNull();
  } finally { height.mockRestore(); width.mockRestore(); }
});

it("bounds overlapping vertical merges across ten thousand records without changing the logical span", async () => {
  const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(128);
  const width = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(44);
  try {
    const records = Array.from({ length: 10000 }, (_, i) => ({ name: "T" + i, team: "One", hours: Math.floor((i + 10) / 20) }));
    const features = tableFeatures({ ...cellSpans(), ...pinnedRows() });
    const merged = [{ accessorKey: "team", spanRows: true }, { accessorKey: "hours", spanRows: true }, columns[0]!];
    function Teams() {
      const engine = useTable({ ...fields, data: records, features, columns: merged, initialState: { rowPinning: { bottom: ["T9999"] } } });
      return <><output>{engine.getCellSpanIndex().rowSpans.team![0]}</output>
        <Table maxHeight={128} model={tanStackModel(engine, { virtualRows: virtualRows(), details: details(() => "Panel") })} /></>;
    }
    render(<Teams />);
    const table = screen.getByRole("table");
    expect(Number(screen.getByRole("status").textContent)).toBeGreaterThan(9900);
    expect(table.getAttribute("aria-rowcount")).toBe("10001");
    expect(table.querySelectorAll("tr").length).toBeLessThan(50);
    expect(screen.getByText("T9999")).toBeDefined();
    await userEvent.click(screen.getByLabelText("Details for T0"));
    expect(screen.getByText("Panel").closest("td")?.colSpan).toBe(4);
    expect(table.querySelectorAll("tr").length).toBeLessThan(50);
    expect(table.querySelector('td[rowspan="19"]')?.textContent).toBe("One");
    expect(Number(screen.getByRole("status").textContent)).toBeGreaterThan(9900);
  } finally { height.mockRestore(); width.mockRestore(); }
});

it("restores a draft after filtering and paging without moving focus or duplicating a pending save", async () => {
  const user = userEvent.setup();
  let reject!: () => void;
  const save = vi.fn().mockImplementationOnce(() => new Promise<void>((_, fail) => { reject = fail; }));
  function Sheet() {
    const engine = useTable({ ...fields, features: filters, initialState: { pagination: { pageIndex: 0, pageSize: 1 } } });
    return <>
      <button onClick={() => engine.nextPage()}>Next</button>
      <button onClick={() => engine.previousPage()}>Back</button>
      <input type="search" aria-label="Find" onChange={e => engine.setGlobalFilter(e.target.value)} />
      <Table model={tanStackModel(engine, { editing: editing(),
        columns: { hours: { edit: { value: row => String(row.hours), save } } } })} />
    </>;
  }
  render(<Sheet />);
  await user.click(screen.getByLabelText("Edit Hours for Ada"));
  const box = () => screen.getByRole("textbox") as HTMLInputElement;
  await user.clear(box());
  await user.type(box(), "42");
  const find = screen.getByRole("searchbox");
  await user.type(find, "Ben");
  expect(screen.queryByRole("textbox")).toBeNull();
  await user.clear(find);
  expect(box().value).toBe("42");
  expect(document.activeElement).toBe(find);
  await user.click(screen.getByText("Save"));
  await user.click(screen.getByText("Next"));
  expect(screen.queryByRole("textbox")).toBeNull();
  await user.click(screen.getByText("Back"));
  expect(box().readOnly).toBe(true);
  await user.click(screen.getByText("Save"));
  expect(save).toHaveBeenCalledTimes(1);
  await act(async () => reject());
  expect(screen.getByRole("alert").textContent).toContain("Could not save");
  expect(box().value).toBe("42");
  await user.click(screen.getByText("Save"));
  await user.click(screen.getByText("Next"));
  await user.click(screen.getByText("Back"));
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(save).toHaveBeenLastCalledWith(data[0], "42");
});
