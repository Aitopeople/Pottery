import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/ui/data-table";
import { PotteryProvider } from "@/components/ui/pottery-provider";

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
  render(<DataTable aria-label="회원" columns={columns} rows={rows} getRowId={(r) => r.id} selectable onSelectedChange={onSelectedChange} />);
  return {
    all: screen.getByRole("checkbox", { name: "Select all rows" }),
    first: screen.getByRole("checkbox", { name: "Select A-1" }),
    second: screen.getByRole("checkbox", { name: "Select A-2" }),
  };
}

describe("DataTable presentation", () => {
  it("keeps an explicit control track aligned during loading and after data arrives", () => {
    const props = { rows, getRowId: (row: Row) => row.id,
      columns: [{ ...columns[0]!, control: true, align: "center" as const, width: 96 }] };
    const { rerender } = render(<DataTable {...props} loading />);
    const table = screen.getByRole("table");
    expect(table.querySelectorAll("th[data-control],td[data-control]")).toHaveLength(rows.length + 1);
    rerender(<DataTable {...props} />);
    expect(table.querySelectorAll("td[data-control].text-center")).toHaveLength(rows.length);
  });

  it("keeps data-row tracking separate from sorting, details and loading", () => {
    const props = { rows, columns, getRowId: (r: Row) => r.id };
    const { rerender } = render(<DataTable {...props} />);
    const table = screen.getByRole("table");
    expect(table.querySelector("[data-highlight]")).toBeNull();
    rerender(<DataTable {...props} highlightOnHover surface="outlined" layout="fixed" density="compact"
      renderExpandedRow={row => row.id} defaultExpanded={["A-1"]} />);
    expect(table.parentElement?.dataset.surface).toBe("outlined");
    expect(table.dataset.density).toBe("compact");
    expect(table.querySelectorAll("tbody tr[data-highlight]")).toHaveLength(2);
    expect(table.querySelector("thead [data-highlight]")).toBeNull();
    rerender(<DataTable {...props} highlightOnHover loading />);
    expect(table.querySelector("[data-highlight]")).toBeNull();
    rerender(<DataTable {...props} highlightOnHover rows={[]} empty="Empty" />);
    expect(table.querySelector("[data-highlight]")).toBeNull();
  });
});

describe("DataTable keyboard", () => {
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
    const view = render(<DataTable {...props} selected={["other"]} onSelectedChange={previous} />);
    const target = screen.getByRole("checkbox", { name: "Select A-1" });
    view.rerender(<DataTable {...props} selected={["outside", "A-2"]} onSelectedChange={next} />);
    await user.click(target);
    expect(next).toHaveBeenLastCalledWith(["outside", "A-2", "A-1"]);
    expect(previous).not.toHaveBeenCalled();
    expect(target.getAttribute("aria-checked")).toBe("false");
    view.rerender(<DataTable {...props} selected={["outside", "A-1", "A-2"]} onSelectedChange={next}
      labels={{ selectRow: id => id + " 선택" }} />);
    expect(screen.getByRole("checkbox", { name: "A-1 선택", checked: true })).toBe(target);
    await user.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    expect(next).toHaveBeenLastCalledWith(["outside"]);
    view.rerender(<DataTable {...props} selectionDisabled onSelectedChange={next} />);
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
    render(<DataTable aria-label="회원" columns={columns} rows={rows} getRowId={(r) => r.id} />);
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

describe("DataTable sorting", () => {
  it("sorts in client mode with Enter and Space on a header: first direction, the other, then none", async () => {
    const user = userEvent.setup();
    render(<DataTable aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} />);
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
    render(<DataTable aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} />);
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
    render(<DataTable aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} sort={{ key: "id", direction: "asc" }} onSortChange={onSortChange} />);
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
    render(<DataTable aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} />);
    expect(screen.queryByRole("button", { name: "이름" })).toBeNull();
  });
});

describe("DataTable loading", () => {
  it("shows as many skeleton rows as rows shown, marks the table busy and keeps the header", () => {
    const { rerender } = render(<DataTable aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} selectable />);
    rerender(<DataTable aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} selectable loading labels={{ loading: "불러오는 중" }} />);
    const table = screen.getByRole("table", { name: "항목" });
    expect(table.getAttribute("aria-busy")).toBe("true");
    expect(table.querySelectorAll("tbody tr[data-loading]")).toHaveLength(3);
    expect(screen.getByText("불러오는 중")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Select all rows" }).hasAttribute("data-disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "번호" })).toBeTruthy();
  });

  it("shows five skeleton rows on the first load and never the empty message", () => {
    render(<DataTable aria-label="항목" columns={sortColumns} rows={[]} getRowId={(r) => r.id} loading empty="없음" />);
    expect(screen.getByRole("table").querySelectorAll("tbody tr[data-loading]")).toHaveLength(5);
    expect(screen.queryByText("없음")).toBeNull();
  });

  it("takes loadingRows over the row count", () => {
    render(<DataTable aria-label="항목" columns={sortColumns} rows={items} getRowId={(r) => r.id} loading loadingRows={20} />);
    expect(screen.getByRole("table").querySelectorAll("tbody tr[data-loading]")).toHaveLength(20);
  });
});

describe("fixed layout", () => {
  const props = { layout: "fixed" as const, rows, columns, getRowId: (r: Row) => r.id };
  it("retains widths, disclosure and selection by key and recomputes the visible span", async () => {
    const user = userEvent.setup();
    const renderExpandedRow = (r: Row) => "More " + r.id;
    const data = { ...props, selectable: true, renderExpandedRow, canExpand: (r: Row) => r.id === "A-1" };
    const more = { ...columns[0]!, key: "extra", header: "Extra", width: 96 };
    const { rerender } = render(<DataTable {...data} columns={[...columns, more]} />);
    const size = () => Array.from(document.querySelectorAll("col"), el => el.style.width);
    expect(size()).toEqual(["48px", "48px", "128px", "96px"]);
    expect(screen.queryByLabelText("Details for A-2")).toBeNull();
    const button = screen.getByRole("button", { name: "Details for A-1" });
    await user.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(button.getAttribute("aria-controls")!)?.textContent).toBe("More A-1");
    await user.click(screen.getByLabelText("Select A-2"));
    rerender(<DataTable {...data} rows={[...rows].reverse()} columns={[...columns, { ...more, hidden: true }]} />);
    expect(screen.getByText("More A-1").closest("td")?.colSpan).toBe(3);
    expect(screen.getByLabelText("Select A-2").getAttribute("aria-checked")).toBe("true");
    expect(size()).toEqual(["48px", "48px", "128px"]);
    await user.click(button);
    expect(screen.queryByText("More A-1")).toBeNull();
  });

  it("reserves short page space on the scroll container without adding rows", () => {
    render(<DataTable {...props} reserveRows={8} />);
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
      const { rerender } = render(<DataTable {...data} />);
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
        rerender(<DataTable {...data} loading={loading} rows={[]} />);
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
  render(<DataTable columns={sortable} rows={data} getRowId={(r) => r.id} />);
  const order = () => screen.getAllByRole("row").slice(1).map((row) => row.querySelector("td")!.textContent);
  for (const name of ["Amount", "Day"]) {
    await user.click(screen.getByRole("button", { name }));
    expect(order()).toEqual(["r5:0", "r2:1", "r4:2", "r0:3", "r1:NaN", "r3:NaN"]);
    await user.click(screen.getByRole("button", { name }));
    expect(order()).toEqual(["r0:3", "r4:2", "r2:1", "r5:0", "r1:NaN", "r3:NaN"]);
  }
});

describe("DataTable language", () => {
  it("sorts text in the page's language and says so in it", () => {
    const rows = ["Ä", "Z", "가", "A"].map((name) => ({ name }));
    const table = (locale: "ko" | "en", list: typeof rows) => (
      <PotteryProvider locale={locale}>
        <DataTable columns={[{ key: "name", header: "Name", cell: (r) => r.name, sortable: true }]} rows={list} getRowId={(r) => r.name} defaultSort={{ key: "name", direction: "asc" }} />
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
