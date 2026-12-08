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
