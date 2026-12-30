import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { tableModel, type TableColumn, type TableMatchingSelection, type TableSort, type ModelOptions } from "@/components/ui/table-model";
import { sorting } from "@/components/ui/table-sorting";
import { selection as rowSelection } from "@/components/ui/table-selection";
import { matching as querySelection } from "@/components/ui/table-matching";
import { ordering } from "@/components/ui/table-ordering";
import { sizing } from "@/components/ui/table-sizing";
import { useTablePreferences } from "@/components/ui/table-preferences";
import { tree } from "@/components/ui/table-tree";
import { details } from "@/components/ui/table-details";
import { expansion } from "@/components/ui/table-expansion";
import { editing } from "@/components/ui/table-editing";
import { virtualRows } from "@/components/ui/table-virtual";
import { feedback } from "@/components/ui/table-feedback";
import { Table } from "@/components/ui/table";
import { JobControls, ProjectHours, InlineHours, InvalidHours } from "./table.stories";
import { PotteryProvider } from "@/components/ui/pottery-provider";

// Share the original scenario inputs across the behavioral regression tests.
interface FixtureProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  layout?: "auto" | "fixed";
  stickyHeader?: boolean;
  maxHeight?: React.CSSProperties["maxHeight"];
  reserveRows?: number;
  virtualize?: boolean;
  reorderable?: boolean;
  columnOrder?: string[];
  defaultColumnOrder?: string[];
  onColumnOrderChange?: (keys: string[]) => void;
  columnWidths?: Record<string, number>;
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  getSubRows?: (row: T) => T[] | undefined;
  renderExpandedRow?: (row: T) => React.ReactNode;
  detailLayout?: "row" | "viewport";
  canExpand?: (row: T) => boolean;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  selectable?: boolean;
  canSelect?: (row: T) => boolean;
  selected?: string[];
  queryKey?: string;
  matchingSelection?: TableMatchingSelection;
  onMatchingSelectionChange?: (selection: TableMatchingSelection) => void;
  defaultSelected?: string[];
  surface?: "plain" | "quiet" | "inset" | "outlined";
  highlightOnHover?: boolean;
  density?: "compact" | "regular" | "spacious";
  overflowMode?: "wrap" | "nowrap" | "truncate" | "fade";
  onSelectedChange?: (ids: string[]) => void;
  selectionDisabled?: boolean;
  sort?: TableSort | null;
  multiSort?: boolean;
  defaultSorts?: TableSort[];
  sorts?: TableSort[];
  onSortsChange?: (sorts: TableSort[]) => void;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort | null) => void;
  loading?: boolean;
  loadingRows?: number;
  empty?: React.ReactNode;
  labels?: ModelOptions<T>["labels"];
  "aria-label"?: string;
  classNames?: Partial<Record<"head" | "sort" | "row" | "cell" | "expand" | "detail", string>>;
  className?: string;
}

function Fixture<T>(p: FixtureProps<T>) {
  const initial = p.defaultSorts ?? (p.defaultSort ? [p.defaultSort] : []);
  const controlled = p.sorts ?? (p.sort === undefined ? undefined : p.sort ? [p.sort] : []);
  const model = tableModel<T>({
    rows: p.rows, columns: p.columns, getRowId: p.getRowId,
    labels: p.labels, highlightOnHover: p.highlightOnHover, classNames: p.classNames,
    sorting: p.columns.some(c => c.sortable) ? sorting({
      multiple: p.multiSort ?? !!(p.sorts || p.defaultSorts), onChange: keys => { p.onSortsChange?.(keys); p.onSortChange?.(keys[0] ?? null); },
      ...(controlled ? { mode: "server", value: controlled } : { defaultValue: initial }),
    }) : undefined,
    selection: p.selectable ? rowSelection({
      ...(p.selected ? { value: p.selected } : { defaultValue: p.defaultSelected }),
      canSelect: p.canSelect, disabled: p.selectionDisabled, onChange: p.onSelectedChange,
      matching: p.queryKey && p.onMatchingSelectionChange ? querySelection({
        value: p.matchingSelection, queryKey: p.queryKey, onChange: p.onMatchingSelectionChange,
      }) : undefined,
    }) : undefined,
    expansion: p.renderExpandedRow || p.getSubRows || p.defaultExpanded ? expansion({
      ...(p.expanded ? { value: p.expanded } : { defaultValue: p.defaultExpanded }),
      onChange: p.onExpandedChange, canExpand: p.canExpand,
    }) : undefined,
    tree: p.getSubRows && tree(p.getSubRows),
    details: p.renderExpandedRow && details(p.renderExpandedRow, p.detailLayout),
    editing: p.columns.some(col => col.edit) ? editing() : undefined,
    ordering: p.reorderable ? ordering({ ...(p.columnOrder ? { value: p.columnOrder } : { defaultValue: p.defaultColumnOrder }),
      onChange: p.onColumnOrderChange }) : undefined,
    sizing: p.columnWidths || p.columns.some(col => col.resizable) ? sizing({ ...(p.columnWidths ? { value: p.columnWidths } : {}), onChange: p.onColumnWidthsChange }) : undefined,
    virtualRows: p.virtualize ? virtualRows() : undefined,
    feedback: feedback({ loading: p.loading, loadingRows: p.loadingRows, empty: p.empty }),
  });
  return <Table model={model} aria-label={p["aria-label"]} className={p.className} surface={p.surface}
    layout={p.layout} stickyHeader={p.stickyHeader} maxHeight={p.maxHeight} reserveRows={p.reserveRows}
    density={p.density} overflowMode={p.overflowMode} />;
}

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = [
  { id: "A-1", name: "김하늘" },
  { id: "A-2", name: "이도윤" },
];
const columns = [{ key: "name", header: "이름", cell: (r: Row) => r.name }];

function setup(onSelectedChange = vi.fn()) {
  render(<Fixture aria-label="회원" columns={columns} rows={rows} getRowId={(r) => r.id} selectable onSelectedChange={onSelectedChange} />);
  return {
    all: screen.getByRole("checkbox", { name: "Select all rows" }),
    first: screen.getByRole("checkbox", { name: "Select A-1" }),
    second: screen.getByRole("checkbox", { name: "Select A-2" }),
  };
}

describe("Table presentation", () => {
  it("keeps an explicit control track aligned during loading and after data arrives", () => {
    const props = { rows, getRowId: (row: Row) => row.id,
      columns: [{ ...columns[0]!, control: true, align: "center" as const, width: 96 }] };
    const { rerender } = render(<Fixture {...props} loading />);
    const table = screen.getByRole("table");
    expect(table.querySelectorAll("th[data-control],td[data-control]")).toHaveLength(rows.length + 1);
    rerender(<Fixture {...props} />);
    expect(table.querySelectorAll("td[data-control].text-center")).toHaveLength(rows.length);
  });

  it("keeps data-row tracking separate from sorting, details and loading", () => {
    const props = { rows, columns, getRowId: (r: Row) => r.id, defaultExpanded: ["A-1"] };
    const { rerender } = render(<Fixture {...props} />);
    const table = screen.getByRole("table");
    expect(table.querySelector("[data-highlight]")).toBeNull();
    rerender(<Fixture {...props} highlightOnHover surface="outlined" layout="fixed" density="compact"
      renderExpandedRow={row => row.id} />);
    expect(table.parentElement?.dataset.surface).toBe("outlined");
    expect(table.dataset.density).toBe("compact");
    expect(table.querySelectorAll("tbody tr[data-highlight]")).toHaveLength(2);
    expect(table.querySelector("thead [data-highlight]")).toBeNull();
    rerender(<Fixture {...props} highlightOnHover loading />);
    expect(table.querySelector("[data-highlight]")).toBeNull();
    rerender(<Fixture {...props} highlightOnHover rows={[]} empty="Empty" />);
    expect(table.querySelector("[data-highlight]")).toBeNull();
  });
});

describe("Table keyboard", () => {
  it("limits select all to eligible rows and preserves locked and off-page IDs", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const props = { columns, rows, getRowId: (row: Row) => row.id, selectable: true,
      defaultSelected: ["other", "A-2"], onSelectedChange: change };
    const view = render(<Fixture {...props} canSelect={row => row.id === "A-1"} />);
    const all = screen.getByLabelText("Select all rows");
    const locked = screen.getByLabelText("Select A-2");
    await user.click(locked);
    expect(change).not.toHaveBeenCalled();
    expect(all.getAttribute("aria-checked")).toBe("false");
    await user.click(all);
    expect(change).toHaveBeenLastCalledWith(["other", "A-2", "A-1"]);
    expect(all.getAttribute("aria-checked")).toBe("true");
    await user.click(all);
    expect(change).toHaveBeenLastCalledWith(["other", "A-2"]);
    view.rerender(<Fixture {...props} canSelect={() => false} />);
    await user.click(all);
    expect(change).toHaveBeenCalledTimes(2);
  });

  it("moves through the select-all and row checkboxes with Tab, in reading order", async () => {
    const user = userEvent.setup();
    const { all, first, second } = setup();
    await user.tab();
    expect(document.activeElement).toBe(all);
    await user.tab();
    expect(document.activeElement).toBe(first);
    await user.tab();
    expect(document.activeElement).toBe(second);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(first);
  });

  it("selects a row with Space and the header checkbox turns indeterminate", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    const { all, first } = setup(onSelectedChange);
    await user.tab();
    await user.tab();
    await user.keyboard(" ");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["A-1"]);
    expect(first.getAttribute("aria-checked")).toBe("true");
    expect(all.getAttribute("aria-checked")).toBe("mixed");
    await user.keyboard(" ");
    expect(onSelectedChange).toHaveBeenLastCalledWith([]);
    expect(first.getAttribute("aria-checked")).toBe("false");
  });

  it("selects and clears every row from the header checkbox with Space", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    const { all, first, second } = setup(onSelectedChange);
    await user.tab();
    await user.keyboard(" ");
    expect(onSelectedChange).toHaveBeenLastCalledWith(["A-1", "A-2"]);
    expect(all.getAttribute("aria-checked")).toBe("true");
    expect(first.getAttribute("aria-checked")).toBe("true");
    expect(second.getAttribute("aria-checked")).toBe("true");
    await user.keyboard(" ");
    expect(onSelectedChange).toHaveBeenLastCalledWith([]);
    expect(second.getAttribute("aria-checked")).toBe("false");
  });

  it("keeps hidden ids and uses the latest controlled selection, labels and listener", async () => {
    const user = userEvent.setup();
    const previous = vi.fn();
    const next = vi.fn();
    const props = { columns, rows, getRowId: (row: Row) => row.id, selectable: true };
    const view = render(<Fixture {...props} selected={["other"]} onSelectedChange={previous} />);
    const target = screen.getByRole("checkbox", { name: "Select A-1" });
    view.rerender(<Fixture {...props} selected={["outside", "A-2"]} onSelectedChange={next} />);
    await user.click(target);
    expect(next).toHaveBeenLastCalledWith(["outside", "A-2", "A-1"]);
    expect(previous).not.toHaveBeenCalled();
    expect(target.getAttribute("aria-checked")).toBe("false");
    view.rerender(<Fixture {...props} selected={["outside", "A-1", "A-2"]} onSelectedChange={next}
      labels={{ selectRow: id => id + " 선택" }} />);
    expect(screen.getByRole("checkbox", { name: "A-1 선택", checked: true })).toBe(target);
    await user.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    expect(next).toHaveBeenLastCalledWith(["outside"]);
    view.rerender(<Fixture {...props} selectionDisabled onSelectedChange={next} />);
    await user.click(target);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it("does not toggle a checkbox with Enter", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    const { first } = setup(onSelectedChange);
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onSelectedChange).not.toHaveBeenCalled();
    expect(first.getAttribute("aria-checked")).toBe("false");
  });

  it("puts nothing in the Tab order when rows are not selectable", async () => {
    const user = userEvent.setup();
    render(<Fixture aria-label="회원" columns={columns} rows={rows} getRowId={(r) => r.id} />);
    await user.tab();
    expect(document.activeElement).toBe(document.body);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});

interface Item {
  id: string;
  name: string;
  amount?: number;
}

const items: Item[] = [
  { id: "B-2", name: "이도윤", amount: 300 },
  { id: "B-10", name: "김하늘", amount: 1200 },
  { id: "B-1", name: "박서연" },
];
const sortColumns = [
  { key: "id", header: "번호", cell: (r: Item) => r.id, sortable: true },
  { key: "name", header: "이름", cell: (r: Item) => r.name },
  { key: "amount", header: "금액", cell: (r: Item) => r.amount ?? "-", sortable: true, sortFirst: "desc" as const, align: "right" as const },
];
const firstColumn = () => screen.getAllByRole("row").slice(1).map((row) => row.querySelector("td")!.textContent);

describe("Table sorting", () => {
  it("sorts rich cells by value while preserving selection, detail and job control identity", async () => {
    const user = userEvent.setup();
    render(JobControls.render());
    const select = screen.getByLabelText("Select Order sync");
    await user.click(select);
    const detail = screen.getByRole("button", { name: "Details for Order sync" });
    await user.click(detail);
    const sort = screen.getByRole("button", { name: "Latest count" });
    await user.click(sort);
    const first = () => document.querySelector("tbody tr")!.textContent;
    expect(first()).toContain("Image resize");
    await user.click(sort);
    expect(first()).toContain("Daily report");
    expect(select.getAttribute("aria-checked")).toBe("true");
    expect(detail.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(detail.getAttribute("aria-controls")!)?.textContent).toContain("J-218");
    await user.click(screen.getByRole("button", { name: "Pause selected" }));
    const toggle = screen.getByRole("button", { name: "Order sync · Resume" });
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Order sync · Pause" })).toBe(document.activeElement);
    await user.click(screen.getByRole("button", { name: "Order sync · Stop" }));
    await user.click(screen.getByRole("button", { name: "Order sync · Run" }));
    expect(screen.getByRole("button", { name: "Order sync · Pause" })).toBeTruthy();
    expect(select.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("button", { name: "Image resize · Pause" })).toBeTruthy();
    await user.click(sort);
    expect(first()).toContain("Order sync");
  });

  it("sorts in client mode with Enter and Space on a header: first direction, the other, then none", async () => {
    const user = userEvent.setup();
    render(<Fixture aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} />);
    const header = screen.getByRole("button", { name: "번호" });
    await user.tab();
    expect(document.activeElement).toBe(header);
    expect(header.closest("th")!.hasAttribute("aria-sort")).toBe(false);

    await user.keyboard("{Enter}");
    expect(header.closest("th")!.getAttribute("aria-sort")).toBe("ascending");
    expect(firstColumn()).toEqual(["B-1", "B-2", "B-10"]);

    await user.keyboard(" ");
    expect(header.closest("th")!.getAttribute("aria-sort")).toBe("descending");
    expect(firstColumn()).toEqual(["B-10", "B-2", "B-1"]);
    expect(document.activeElement).toBe(header);

    await user.keyboard("{Enter}");
    expect(header.closest("th")!.hasAttribute("aria-sort")).toBe(false);
    expect(firstColumn()).toEqual(["B-2", "B-10", "B-1"]);
  });

  it("starts a column at its sortFirst direction and keeps missing values last", async () => {
    const user = userEvent.setup();
    render(<Fixture aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} />);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "금액" }));
    await user.keyboard("{Enter}");
    expect(screen.getByRole("columnheader", { name: "금액" }).getAttribute("aria-sort")).toBe("descending");
    expect(firstColumn()).toEqual(["B-10", "B-2", "B-1"]);
    await user.keyboard("{Enter}");
    expect(firstColumn()).toEqual(["B-2", "B-10", "B-1"]);
  });

  it("in server mode reports the next sort and shows the rows in the order given", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    render(<Fixture aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} sort={{ key: "id", direction: "asc" }} onSortChange={onSortChange} />);
    expect(screen.getByRole("columnheader", { name: "번호" }).getAttribute("aria-sort")).toBe("ascending");
    expect(firstColumn()).toEqual(["B-2", "B-10", "B-1"]);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "id", direction: "desc" });
    // Controlled: nothing changes until the page passes the new sort.
    expect(screen.getByRole("columnheader", { name: "번호" }).getAttribute("aria-sort")).toBe("ascending");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "amount", direction: "desc" });
  });

  it("leaves headers without sortable as text", () => {
    render(<Fixture aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} />);
    expect(screen.queryByRole("button", { name: "이름" })).toBeNull();
  });
});

describe("Table loading", () => {
  it("shows as many skeleton rows as rows shown, marks the table busy and keeps the header", () => {
    const { rerender } = render(<Fixture aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} selectable />);
    rerender(<Fixture aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} selectable loading labels={{ loading: "불러오는 중" }} />);
    const table = screen.getByRole("table", { name: "항목" });
    expect(table.getAttribute("aria-busy")).toBe("true");
    expect(table.querySelectorAll("tbody tr[data-loading]")).toHaveLength(3);
    expect(screen.getByText("불러오는 중")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Select all rows" }).hasAttribute("data-disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "번호" })).toBeTruthy();
  });

  it("shows five skeleton rows on the first load and never the empty message", () => {
    render(<Fixture aria-label="항목" columns={sortColumns} rows={[]} getRowId={(r) => r.id} loading empty="없음" />);
    expect(screen.getByRole("table").querySelectorAll("tbody tr[data-loading]")).toHaveLength(5);
    expect(screen.queryByText("없음")).toBeNull();
  });

  it("takes loadingRows over the row count", () => {
    render(<Fixture aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} loading loadingRows={20} />);
    expect(screen.getByRole("table").querySelectorAll("tbody tr[data-loading]")).toHaveLength(20);
  });
});

describe("fixed layout", () => {
  const props = { layout: "fixed" as const, rows, columns, getRowId: (r: Row) => r.id };
  it("keeps viewport details bounded when a narrow table releases its pins", () => {
    const client = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(240);
    try {
      const fields = [{ ...columns[0]!, sticky: "start" as const, width: 165 }, { ...columns[0]!, key: "other", width: 240 }];
      const data = { ...props, columns: fields, defaultExpanded: ["A-1"], renderExpandedRow: () => "History" };
      const view = render(<Fixture {...data} detailLayout="viewport" />);
      expect(screen.getByText("History").style.maxWidth).toBe("240px");
      expect(screen.getByText("History").classList.contains("sticky")).toBe(true);
      expect(screen.getAllByText("김하늘")[0]!.closest("td")!.style.position).toBe("");
      view.rerender(<Fixture {...data} />);
      expect(screen.getByText("History").style.maxWidth).toBe("");
      expect(screen.getByText("History").classList.contains("sticky")).toBe(false);
    } finally { client.mockRestore(); }
  });

  it("retains widths, disclosure and selection by key and recomputes the visible span", async () => {
    const user = userEvent.setup();
    const renderExpandedRow = (r: Row) => "More " + r.id;
    const data = { ...props, selectable: true, renderExpandedRow, canExpand: (r: Row) => r.id === "A-1" };
    const more = { ...columns[0]!, key: "extra", header: "Extra", width: 96 };
    const { rerender } = render(<Fixture {...data} columns={[...columns, more]} />);
    const size = () => Array.from(document.querySelectorAll("col"), el => el.style.width);
    expect(size()).toEqual(["48px", "48px", "128px", "96px"]);
    expect(screen.queryByLabelText("Details for A-2")).toBeNull();
    const button = screen.getByRole("button", { name: "Details for A-1" });
    await user.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(button.getAttribute("aria-controls")!)?.textContent).toBe("More A-1");
    await user.click(screen.getByLabelText("Select A-2"));
    rerender(<Fixture {...data} rows={[...rows].reverse()} columns={[...columns, { ...more, hidden: true }]} />);
    expect(screen.getByText("More A-1").closest("td")?.colSpan).toBe(3);
    expect(screen.getByLabelText("Select A-2").getAttribute("aria-checked")).toBe("true");
    expect(size()).toEqual(["48px", "48px", "128px"]);
    await user.click(button);
    expect(screen.queryByText("More A-1")).toBeNull();
  });

  it("reserves short page space on the scroll container without adding rows", () => {
    render(<Fixture {...props} reserveRows={8} />);
    const table = screen.getByRole("table");
    expect(table.parentElement?.style.minHeight).toContain("--spacing-control-lg");
    expect(table.parentElement?.style.minHeight).toContain("22rem");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(rows.length);
  });

  it("sizes by constraints and container, including pending and empty states", async () => {
    const client = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(720);
    try {
      const data = { ...props, columns: [
        { ...columns[0]!, minWidth: 120, maxWidth: 160, resizable: true },
        { ...columns[0]!, minWidth: 100, key: "b", flex: 2 },
        { ...columns[0]!, minWidth: 100, key: "c" },
      ] };
      const user = userEvent.setup();
      const { rerender } = render(<Fixture {...data} />);
      const size = () => Array.from(document.querySelectorAll("col"), el => el.style.width);
      expect(size()).toEqual(["160px", "340px", "220px"]);
      const handle = screen.getByRole("separator", { name: "Resize 이름" });
      handle.focus();
      await user.keyboard("{ArrowLeft}");
      expect(size()[0]).toBe("152px");
      await user.keyboard("{Home}{ArrowLeft}");
      expect(size()[0]).toBe("120px");
      await user.keyboard("{End}{ArrowRight}");
      expect(size()[0]).toBe("160px");
      await user.keyboard("{Enter}");
      for (const loading of [true, false]) {
        rerender(<Fixture {...data} loading={loading} rows={[]} />);
        expect(size()).toEqual(["160px", "340px", "220px"]);
      }
    } finally { client.mockRestore(); }
  });
});

it("keeps NaN and invalid dates last in both directions, in the order given", async () => {
  const user = userEvent.setup();
  const data = [3, NaN, 1, NaN, 2, 0].map((amount, i) => ({ id: `r${i}`, amount, day: new Date(amount) }));
  const sortable = [
    { key: "amount", header: "Amount", cell: (r: (typeof data)[number]) => `${r.id}:${r.amount}`, sortable: true },
    { key: "day", header: "Day", cell: () => "", sortable: true },
  ];
  render(<Fixture columns={sortable} rows={data} getRowId={(r) => r.id} />);
  const order = () => screen.getAllByRole("row").slice(1).map((row) => row.querySelector("td")!.textContent);
  for (const name of ["Amount", "Day"]) {
    await user.click(screen.getByRole("button", { name }));
    expect(order()).toEqual(["r5:0", "r2:1", "r4:2", "r0:3", "r1:NaN", "r3:NaN"]);
    await user.click(screen.getByRole("button", { name }));
    expect(order()).toEqual(["r0:3", "r4:2", "r2:1", "r5:0", "r1:NaN", "r3:NaN"]);
  }
});

describe("Table language", () => {
  it("sorts text in the page's language and says so in it", () => {
    const rows = ["Ä", "Z", "가", "A"].map((name) => ({ name }));
    const table = (locale: "ko" | "en", list: typeof rows) => (
      <PotteryProvider locale={locale}>
        <Fixture columns={[{ key: "name", header: "Name", cell: (r) => r.name, sortable: true }]} rows={list} getRowId={(r) => r.name} defaultSort={{ key: "name", direction: "asc" }} />
      </PotteryProvider>
    );
    const order = () => screen.getAllByRole("cell").map((cell) => cell.textContent);
    const { rerender } = render(table("en", rows));
    expect(order()).toEqual([...rows.map((r) => r.name)].sort(new Intl.Collator("en", { sensitivity: "base" }).compare));
    rerender(table("ko", rows));
    expect(order()).toEqual([...rows.map((r) => r.name)].sort(new Intl.Collator("ko", { sensitivity: "base" }).compare));
    rerender(table("ko", []));
    expect(order()).toEqual(["데이터가 없어요"]);
  });
});

const list = { columns: sortColumns, rows: items, getRowId: (r: Item) => r.id };
const bodyIds = () => Array.from(document.querySelectorAll("tbody tr"), tr => tr.firstElementChild?.textContent);

it("sorts ties by priority and leaves controlled multi-sort rows in server order", async () => {
  const user = userEvent.setup();
  const tied = [items[1]!, { ...items[0]!, amount: 1200 }, items[2]!];
  const changed = vi.fn();
  const view = render(<Fixture {...list} rows={tied} multiSort onSortsChange={changed} />);
  await user.click(screen.getByText("금액"));
  await user.click(screen.getByText("번호"));
  expect(bodyIds()).toEqual(["B-2", "B-10", "B-1"]);
  expect(document.querySelectorAll("th[aria-sort]")).toHaveLength(1);
  expect(screen.getByRole("button", { name: /priority 2, ascending/ })).toBeTruthy();
  const sorts = [{ key: "amount", direction: "desc" }, { key: "id", direction: "asc" }] as const;
  expect(changed).toHaveBeenLastCalledWith(sorts);
  view.rerender(<Fixture {...list} rows={tied} sorts={[...sorts]} onSortsChange={changed} />);
  await user.click(screen.getByRole("button", { name: /priority 2/ }));
  expect(changed).toHaveBeenLastCalledWith([sorts[0], { key: "id", direction: "desc" }]);
  expect(bodyIds()).toEqual(tied.map(r => r.id));
});

it("reorders visible peers while preserving pins, hidden keys and keyboard focus", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const fields = [{ ...sortColumns[0]!, sticky: "start" as const }, sortColumns[1]!,
    { ...sortColumns[1]!, key: "secret", hidden: true }, sortColumns[2]!];
  render(<Fixture {...list} columns={fields} reorderable onColumnOrderChange={change} />);
  const handle = screen.getByLabelText("Move 이름");
  handle.focus();
  await user.keyboard("{ArrowRight}");
  expect(change).toHaveBeenCalledWith(["id", "amount", "secret", "name"]);
  expect(document.activeElement).toBe(handle);
  expect(document.querySelector("tbody tr")?.lastElementChild?.textContent).toBe(items[0]!.name);
  await user.click(handle);
  await user.click(screen.getByLabelText("Move 금액"));
  expect(change).toHaveBeenLastCalledWith(["id", "name", "secret", "amount"]);
});

it("retains an invalid or rejected draft across sorting and restores focus after retry", async () => {
  const user = userEvent.setup();
  const save = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(undefined);
  const edit = { value: (row: Item) => row.name, validate: (v: string) => v ? undefined : "Required", save };
  render(<Fixture {...list} columns={[sortColumns[0]!, { ...sortColumns[1]!, edit }]} />);
  const name = "Edit 이름 for B-2";
  await user.click(screen.getByLabelText(name));
  const input = screen.getByRole("textbox");
  await user.clear(input);
  await user.keyboard("{Enter}");
  expect(screen.getByRole("alert").textContent).toBe("Required");
  expect(save).not.toHaveBeenCalled();
  await user.type(input, "Lee{Enter}");
  expect((await screen.findByRole("alert")).textContent).toContain("Could not save");
  await user.click(screen.getByText("번호"));
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("Lee");
  await user.click(screen.getByText("Save"));
  expect(save).toHaveBeenLastCalledWith(items[0], "Lee");
  expect(document.activeElement).toBe(screen.getByLabelText(name));
  await user.click(screen.getByLabelText(name));
  await user.keyboard("{Escape}");
  expect(save).toHaveBeenCalledTimes(2);
});

it("sorts siblings and retains child selection while the parent is collapsed", async () => {
  const user = userEvent.setup();
  render(<Fixture {...list} selectable rows={[items[2]!]}
    getSubRows={r => r.id === "B-1" ? [items[1]!, items[0]!] : undefined} />);
  const branch = screen.getByLabelText("Details for B-1");
  await user.click(branch);
  await user.click(screen.getByText("번호"));
  const boxes = () => screen.getAllByRole("checkbox").map(el => el.getAttribute("aria-label"));
  expect(boxes().slice(1)).toEqual(["Select B-1", "Select B-2", "Select B-10"]);
  await user.click(screen.getByLabelText("Select B-2"));
  await user.click(branch);
  expect(boxes().length).toBe(2);
  await user.click(branch);
  expect(screen.getByLabelText("Select B-2").getAttribute("aria-checked")).toBe("true");
  expect(screen.getByLabelText("Select B-1").getAttribute("aria-checked")).toBe("false");
});

it("windows a bounded list and restores all rows without a scroll bound", () => {
  const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(128);
  const width = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(44);
  try {
    const records = Array.from({ length: 300 }, (_, i) => ({ id: String(i), name: String(i) }));
    const props = { ...list, rows: records, virtualize: true };
    const view = render(<Fixture {...props} maxHeight={128} />);
    expect(screen.getByRole("table").getAttribute("aria-rowcount")).toBe("301");
    const indices = document.querySelectorAll("tr[aria-rowindex]");
    expect(indices.length).toBeGreaterThan(0);
    expect(indices.length).toBeLessThan(30);
    view.rerender(<Fixture {...props} />);
    expect(bodyIds()).toHaveLength(300);
  } finally { height.mockRestore(); width.mockRestore(); }
});

it("keeps exclusions across pages and rejects an unrelated query scope", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const matchingSelection = { queryKey: "north", excluded: ["off-page", "B-1"] };
  const props = { ...list, matchingSelection, onMatchingSelectionChange: change, selectable: true };
  const view = render(<Fixture {...props} queryKey="north" />);
  await user.click(screen.getByLabelText("Select B-2"));
  expect(change).toHaveBeenCalledWith({ queryKey: "north", excluded: ["off-page", "B-1", "B-2"] });
  await user.click(screen.getByLabelText("Select rows on this page"));
  expect(change).toHaveBeenLastCalledWith({ queryKey: "north", excluded: ["off-page"] });
  view.rerender(<Fixture {...props} queryKey="south" />);
  expect(screen.getByLabelText("Select B-2").getAttribute("aria-checked")).toBe("false");
});

it("isolates saved widths and ordering by storage key and recovers from malformed preferences", async () => {
  const user = userEvent.setup();
  function Saved({ storageKey }: { storageKey: string }) {
    const prefs = useTablePreferences(storageKey);
    return <><button onClick={prefs.reset}>Reset</button>
      <Fixture {...list} columnOrder={prefs.order.value} onColumnOrderChange={prefs.order.onChange}
        columnWidths={prefs.widths.value} onColumnWidthsChange={prefs.widths.onChange} layout="fixed" reorderable /></>;
  }
  localStorage.setItem("one", JSON.stringify({ columnOrder: ["amount", "name"], columnWidths: { amount: 205 } }));
  localStorage.setItem("two", "{");
  try {
    const view = render(<Saved storageKey="one" />);
    expect(bodyIds()[0]).toBe("300");
    expect(document.querySelector("col")?.style.width).toBe("205px");
    view.rerender(<Saved storageKey="two" />);
    expect(bodyIds()[0]).toBe("B-2");
    await user.click(screen.getByLabelText("Move 번호"));
    await user.click(screen.getByLabelText("Move 이름"));
    view.rerender(<Saved storageKey="one" />);
    expect(bodyIds()[0]).toBe("300");
    view.rerender(<Saved storageKey="two" />);
    expect(bodyIds()[0]).toBe(items[0]!.name);
    await user.click(screen.getByText("Reset"));
    expect(bodyIds()[0]).toBe("B-2");
    view.unmount();
    expect(localStorage.getItem("two")).toBeNull();
  } finally { localStorage.removeItem("one"); localStorage.removeItem("two"); }
});

it("measures detail rows without mounting every record or shifting the next row's identity", async () => {
  const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(128);
  const width = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(44);
  try {
    const records = Array.from({ length: 1000 }, (_, index) => ({ id: String(index), name: "Row " + index }));
    render(<Fixture rows={records} columns={columns} getRowId={r => r.id} maxHeight={128} virtualize
      renderExpandedRow={row => "More " + row.id} />);
    const user = userEvent.setup();
    const table = screen.getByRole("table");
    const first = screen.getByLabelText("Details for 0");
    const next = screen.getByText("Row 1").closest("tr")!;
    await user.click(first);
    expect(table.getAttribute("aria-rowcount")).toBe("1002");
    expect(table.querySelectorAll("tr").length).toBeLessThan(32);
    expect(screen.getByText("More 0").closest("tr")?.getAttribute("aria-rowindex")).toBe("3");
    expect(next.getAttribute("aria-rowindex")).toBe("4");
    await user.click(screen.getByLabelText("Details for 1"));
    await user.click(first);
    expect(table.querySelectorAll("tr").length).toBeLessThan(32);
    expect(screen.queryByText("More 0")).toBeNull();
    expect(screen.getByText("More 1").closest("tr")?.getAttribute("aria-rowindex")).toBe("4");
    expect(document.activeElement).toBe(first);
  } finally { height.mockRestore(); width.mockRestore(); }
});

it("keeps selection, expansion, sort, an active editor and focus across module changes", async () => {
  const user = userEvent.setup();
  const base = {
    rows, getRowId: (r: Row) => r.id,
    columns: [{ ...columns[0]!, sortable: true, edit: { value: (r: Row) => r.name, save: vi.fn() } }],
    editing: editing(), details: details<Row>(r => "More " + r.id),
  };
  const view = (extra: Partial<ModelOptions<Row>>) => <Table model={tableModel<Row>({ ...base, ...extra })} />;
  const initial = { selection: rowSelection<Row>(), sorting: sorting() };
  const ui = render(view(initial));
  await user.click(screen.getByLabelText("Select A-1"));
  await user.click(screen.getByLabelText("Details for A-1"));
  await user.click(screen.getByText("이름"));
  await user.click(screen.getByLabelText("Edit 이름 for A-1"));
  const input = screen.getByRole("textbox") as HTMLInputElement;
  await user.clear(input);
  await user.type(input, "Draft");
  ui.rerender(view({ ordering: ordering() }));
  expect(document.activeElement).toBe(input);
  expect(screen.getByText("More A-1")).toBeTruthy();
  ui.rerender(view(initial));
  expect(screen.getByLabelText("Select A-1").getAttribute("aria-checked")).toBe("true");
  expect(screen.getByText("이름").closest("th")?.getAttribute("aria-sort")).toBe("ascending");
  expect(screen.getByRole("textbox")).toBe(input);
  expect(input.value).toBe("Draft");
  expect(document.activeElement).toBe(input);
});

it("uses late defaults once and lets the caller reset by changing the React key", async () => {
  const view = (enabled: boolean, key = "a") => <Table key={key} model={tableModel({
    rows, columns, getRowId: row => row.id, selection: enabled ? rowSelection({ defaultValue: ["A-1"] }) : undefined,
  })} />;
  const ui = render(view(false));
  const selected = () => screen.getByLabelText("Select A-1").getAttribute("aria-checked");
  ui.rerender(view(true));
  expect(selected()).toBe("true");
  await userEvent.setup().click(screen.getByLabelText("Select A-1"));
  ui.rerender(view(false));
  ui.rerender(view(true));
  expect(selected()).toBe("false");
  ui.rerender(view(true, "b"));
  expect(selected()).toBe("true");
});

it("only edits leaf hours and updates the parent total on save", async () => {
  const user = userEvent.setup();
  render(ProjectHours.render());
  expect(screen.queryByLabelText("Edit Hours for P-01")).toBeNull();
  await user.click(screen.getByLabelText("Edit Hours for P-03"));
  const input = screen.getByRole("textbox");
  expect(input.getAttribute("inputmode")).toBe("numeric");
  await user.clear(input);
  await user.type(input, "26");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Site refresh").closest("tr")?.textContent).toContain("38");
  expect(document.activeElement).toBe(screen.getByLabelText("Edit Hours for P-03"));
});

it("opens editable and invalid examples in the requested state and allows cancellation", async () => {
  const user = userEvent.setup();
  const first = render(InlineHours.render());
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("20");
  expect(screen.queryByRole("alert")).toBeNull();
  first.unmount();
  render(InvalidHours.render());
  expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByRole("alert").textContent).toContain("999");
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(document.activeElement).toBe(screen.getByLabelText("Edit Hours for P-03"));
});

it.each(["success", "failure"])("leaves focus outside the editor on delayed %s", async outcome => {
  const user = userEvent.setup();
  const job = Promise.withResolvers<void>();
  const edit = { value: (row: Item) => row.name, save: () => job.promise, onCancel: vi.fn() };
  const cols = [sortColumns[0]!, { ...sortColumns[1]!, edit }];
  render(<><Fixture {...list} rows={[items[0]!]} columns={cols} /><button>Outside</button></>);
  await user.click(screen.getByLabelText("Edit 이름 for B-2"));
  await user.keyboard("{Enter}");
  const outside = screen.getByText("Outside");
  await user.click(outside);
  await act(async () => outcome === "success" ? job.resolve() : job.reject());
  expect(document.activeElement).toBe(outside);
  expect(edit.onCancel).not.toHaveBeenCalled();
  if (outcome === "failure") {
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(edit.onCancel).toHaveBeenCalledWith(items[0]);
  }
});

it("keeps managed drafts by row and column and discards cancelled values on return", async () => {
  const user = userEvent.setup();
  const edit = { value: (row: Item) => row.name, save: vi.fn() };
  const cols = [sortColumns[0]!, { ...sortColumns[1]!, edit }];
  const page = (index: number, key = "first") => <Fixture {...list} key={key} rows={[items[index]!]} columns={cols} />;
  const view = render(page(0));
  await user.click(screen.getByLabelText("Edit 이름 for B-2"));
  await user.clear(screen.getByRole("textbox"));
  view.rerender(page(1));
  expect(screen.queryByRole("textbox")).toBeNull();
  view.rerender(page(0));
  const restored = screen.getByRole("textbox") as HTMLInputElement;
  expect(restored.value).toBe("");
  await user.type(restored, "New name{Escape}");
  view.rerender(page(1));
  view.rerender(page(0));
  expect(screen.queryByRole("textbox")).toBeNull();
  await user.click(screen.getByLabelText("Edit 이름 for B-2"));
  view.rerender(page(0, "another-account"));
  expect(screen.queryByRole("textbox")).toBeNull();
});
