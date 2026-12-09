import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/ui/data-table";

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
