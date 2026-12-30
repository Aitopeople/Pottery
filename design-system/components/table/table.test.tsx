import { renderToStaticMarkup } from "react-dom/server";
import { tableModel } from "./table-model";
import { sorting } from "./table-sorting";
import { selection } from "./table-selection";
import { expansion } from "./table-expansion";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Expandable, Expanded, GroupedRecords } from "./table.stories";

describe("Table alignment", () => {
  it("pins cells at logical offsets and keeps nowrap separate from disclosure", () => {
    render(<Table overflowMode="nowrap" dir="rtl">
      <TableHeader><TableRow><TableHead sticky="start">Name</TableHead></TableRow></TableHeader>
      <TableBody><TableRow>
        <TableCell sticky="start">June 14</TableCell>
        <TableCell sticky="end" stickyOffset={54} overflowMode="wrap">June 15</TableCell>
        <TableCell><button>Pause</button></TableCell>
      </TableRow></TableBody>
    </Table>);
    const [start, end, custom] = screen.getAllByRole("cell");
    expect(screen.getByRole("columnheader").style.insetInlineStart).toBe(start!.style.insetInlineStart);
    expect(start!.style.position).toBe("sticky");
    expect(end!.style.insetInlineEnd).toBe("54px");
    expect(start!.className).toContain("whitespace-nowrap");
    expect(end!.className).not.toContain("whitespace-nowrap");
    expect(custom!.className).not.toContain("whitespace-nowrap");
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it.each([["compact", "2.25rem"], ["regular", "2.75rem"], ["spacious", "3.25rem"]] as const)(
    "preserves %s row geometry and cell classes when only column layout changes",
    (density, height) => {
      const view = (layout: "auto" | "fixed") => <Table density={density} layout={layout} surface="inset">
        <TableBody><TableRow><TableCell>내용</TableCell></TableRow></TableBody>
      </Table>;
      const { rerender } = render(view("auto"));
      const cell = screen.getByRole("cell");
      const before = cell.className;
      rerender(view("fixed"));
      expect(cell.className).toBe(before);
      expect(cell.className).toContain("--table-cell-padding-y");
      expect(cell.className).not.toContain("py-0");
      expect(screen.getByRole("table").dataset.density).toBe(density);
      expect(cell.className).toContain("group-data-[density=" + density + "]/table:h-[" + height + "]");
    },
  );

  it("reserves space for a local vertical scrollbar only when height is bounded", () => {
    const { rerender } = render(<Table />);
    const region = screen.getByRole("table").parentElement!;
    expect(region.style.scrollbarGutter).toBe("");
    rerender(<Table maxHeight="12rem" stickyHeader />);
    expect(region.style.scrollbarGutter).toBe("stable");
    rerender(<Table maxHeight="none" />);
    expect(region.style.scrollbarGutter).toBe("");
  });

  it("aligns heads at the logical start by default and right with align, with one text-align class each", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead align="right">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>A-1</TableCell>
            <TableCell align="right">₩12,000</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const order = screen.getByRole("columnheader", { name: "Order" }).className;
    const total = screen.getByRole("columnheader", { name: "Total" }).className;
    expect(order).toContain("text-start");
    expect(total).toContain("text-right");
    expect(total).not.toContain("text-left");
    expect(screen.getByRole("cell", { name: "₩12,000" }).className).toContain("text-right");
  });
});

describe("Table expandable project rows", () => {
  it("opens with Enter, spans the selection column too, and closes with Space", async () => {
    const user = userEvent.setup();
    render(Expandable.render());
    const trigger = screen.getByRole("button", { name: "Show items Website", expanded: false });
    const details = document.getElementById(trigger.getAttribute("aria-controls")!)!;
    expect(details.hidden).toBe(true);
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(trigger);
    expect(details.hidden).toBe(false);
    expect(details.previousElementSibling).toBe(trigger.closest("tr"));
    expect(within(details).getByRole("cell").getAttribute("colspan")).toBe(String(screen.getAllByRole("columnheader").length));
    const items = within(details).getByRole("list", { name: "Items in Website" });
    expect(within(items).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Research₩18,000", "Design₩30,000"]);
    expect(screen.getByRole("cell", { name: "₩48,000" })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Select Website", checked: false })).toBeTruthy();
    await user.keyboard(" ");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(details.hidden).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "Select Mobile app" }));
  });

  it.each(["{Escape}", "{Enter}"])("returns focus from the detail row with %s", async (key) => {
    const user = userEvent.setup();
    render(Expanded.render());
    const trigger = screen.getByRole("button", { name: "Hide items Website", expanded: true });
    trigger.focus();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hide items" }));
    await user.keyboard(key);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("sorts by value without moving selection or expansion to a different project", async () => {
    const user = userEvent.setup();
    render(Expanded.render());
    await user.click(screen.getByRole("checkbox", { name: "Select Mobile app" }));
    const sort = screen.getByRole("button", { name: "Total" });
    for (const [direction, first] of [["descending", "Mobile app"], ["ascending", "Guide"], ["none", "Website"]]) {
      await user.click(sort);
      expect(sort.closest("th")?.getAttribute("aria-sort")).toBe(direction);
      expect(screen.getAllByRole("rowheader")[0].textContent).toContain(first);
      const trigger = screen.getByRole("button", { expanded: true });
      expect(trigger.closest("tr")?.nextElementSibling).toBe(screen.getByRole("list", { name: "Items in Website" }).closest("tr"));
      const selected = screen.getByRole("checkbox", { name: "Select Mobile app", checked: true });
      expect(selected.closest("tr")?.hasAttribute("data-selected")).toBe(true);
      expect(trigger.closest("tr")?.hasAttribute("data-selected")).toBe(false);
    }
  });

  it("drops hidden projects' state when filtering and keeps the visible project open", async () => {
    const user = userEvent.setup();
    render(Expanded.render());
    await user.click(screen.getByRole("button", { name: "Show items Mobile app" }));
    await user.click(screen.getByRole("checkbox", { name: "Select Mobile app" }));
    expect(screen.getAllByRole("list")).toHaveLength(2);
    const filter = screen.getByRole("checkbox", { name: "Multiple items only" });
    await user.click(filter);
    expect(document.activeElement).toBe(filter);
    expect(screen.getAllByRole("rowheader")).toHaveLength(1);
    await user.click(filter);
    expect(screen.getByRole("button", { name: "Show items Mobile app", expanded: false })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Select Mobile app", checked: false })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Items in Website" })).toBeTruthy();
  });
});

describe("Table keyboard", () => {
  /** jsdom has no layout: give every element the widths a table wider than its container would have. */
  function widths(content: number, box: number) {
    const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
    const saved = ["scrollWidth", "clientWidth"].map((k) => [k, Object.getOwnPropertyDescriptor(HTMLElement.prototype, k)] as const);
    Object.defineProperty(proto, "scrollWidth", { configurable: true, get: () => content });
    Object.defineProperty(proto, "clientWidth", { configurable: true, get: () => box });
    return () => {
      for (const [k, d] of saved) {
        if (d) Object.defineProperty(proto, k, d);
        else delete proto[k];
      }
    };
  }

  const table = (props: React.ComponentProps<typeof Table> = {}) => (
    <Table {...props}>
      <TableCaption>Recent orders</TableCaption>
      <TableBody>
        <TableRow>
          <TableCell>A-1</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );

  it("shares cell measurements, rechecks late fonts and releases every subscription", async () => {
    const groups: Set<Element>[] = [];
    const fonts = new EventTarget();
    const original = Object.getOwnPropertyDescriptor(document, "fonts");
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    const remove = vi.spyOn(fonts, "removeEventListener");
    vi.stubGlobal("ResizeObserver", class {
      nodes = new Set<Element>();
      constructor() { groups.push(this.nodes); }
      observe(node: Element) { this.nodes.add(node); }
      unobserve(node: Element) { this.nodes.delete(node); }
      disconnect() { this.nodes.clear(); }
    });
    try {
      const view = render(<Table overflowMode="truncate"><TableBody>
        {["One", "Two", "Three"].map(text => <TableRow key={text}><TableCell>{text}</TableCell></TableRow>)}
      </TableBody></Table>);
      expect(groups.filter(g => g.size === 3)).toHaveLength(1);
      const target = screen.getByText("Two");
      Object.defineProperty(target, "scrollWidth", { configurable: true, get: () => 220 });
      Object.defineProperty(target, "clientWidth", { configurable: true, get: () => 120 });
      const restore = widths(220, 120);
      try {
        act(() => { fonts.dispatchEvent(new Event("loadingdone")); });
        const trigger = screen.getByRole("button", { name: "Two" });
        trigger.focus();
        restore();
        act(() => { fonts.dispatchEvent(new Event("loadingdone")); });
        expect(document.activeElement).toBe(trigger);
        await userEvent.setup().tab();
        expect(screen.queryByRole("button")).toBeNull();
        expect(groups.find(g => g.size === 3)).toBeDefined();
      } finally {
        restore();
      }
      view.unmount();
      expect(groups.every(g => g.size === 0)).toBe(true);
      expect(remove).toHaveBeenCalledWith("loadingdone", expect.any(Function));
    } finally {
      vi.unstubAllGlobals();
      if (original) Object.defineProperty(document, "fonts", original);
      else Reflect.deleteProperty(document, "fonts");
    }
  });

  it("adds no Tab stop when the table fits", async () => {
    const restore = widths(300, 300);
    try {
      const user = userEvent.setup();
      render(table());
      await user.tab();
      expect(document.activeElement).toBe(document.body);
      expect(screen.queryByRole("region")).toBeNull();
    } finally {
      restore();
    }
  });

  it("lets the keyboard reach a table that scrolls sideways, as a region named by its caption", async () => {
    const restore = widths(800, 300);
    try {
      const user = userEvent.setup();
      render(table());
      const region = screen.getByRole("region", { name: "Recent orders" });
      await user.tab();
      expect(document.activeElement).toBe(region);
      expect(region.hasAttribute("data-scrollable")).toBe(true);
    } finally {
      restore();
    }
  });

  it("names the region with aria-label when the table has one", () => {
    const restore = widths(800, 300);
    try {
      render(table({ "aria-label": "Orders" }));
      expect(screen.getByRole("region", { name: "Orders" })).toBeTruthy();
    } finally {
      restore();
    }
  });
});

it("keeps its sticky header and pinned columns in its own layer, below dialogs and menus", () => {
  render(<Table stickyHeader maxHeight="12rem" />);
  expect(screen.getByRole("table").parentElement!.classList.contains("isolate")).toBe(true);
});

it("combines merged cells with engine sorting and selection in one native table", async () => {
  const user = userEvent.setup();
  render(GroupedRecords.render());
  expect(screen.getAllByRole("table")).toHaveLength(1);
  expect(document.querySelector("thead th[colspan]")?.getAttribute("colspan")).toBe("2");
  const first = screen.getAllByRole("checkbox")[0]!;
  await user.click(first);
  expect(document.querySelector("tfoot td")?.textContent).toBe("25");
  await user.click(screen.getByRole("button"));
  expect(screen.getAllByRole("checkbox").at(-1)).toBe(first);
  expect(first.getAttribute("aria-checked")).toBe("true");
  expect(document.querySelector("tfoot td")?.textContent).toBe("25");
});

it("uses native wrapping by default and truncates strings in fixed record tracks", () => {
  const view = render(<Table><TableBody><TableRow><TableCell>Standalone</TableCell></TableRow></TableBody></Table>);
  expect(screen.getByRole("cell").firstElementChild).toBeNull();
  view.rerender(<Table layout="fixed" model={tableModel({
    rows: ["Tracked"], getRowId: value => value, columns: [{ key: "title", header: "Title", cell: value => value }],
  })} />);
  expect(screen.getByText("Tracked").classList.contains("truncate")).toBe(true);
});

it("shares controlled order and guarded actions with a hand-written body", async () => {
  const user = userEvent.setup();
  const sort = vi.fn();
  const records = [{ key: "b" }, { key: "a" }];
  render(<Table model={tableModel({
    rows: records, getRowId: item => item.key, selection: selection({ canSelect: item => item.key === "a" }),
    columns: [{ key: "key", header: "Key", cell: item => item.key, sortable: true }],
    sorting: sorting({ mode: "server", value: [], onChange: sort }), expansion: expansion({ canExpand: item => item.key === "b" }),
  })}>
    {model => <TableBody>
      <TableRow><TableCell><button onClick={() => model.toggleSort("key")}>Sort</button></TableCell></TableRow>
      {model.rows.map(item => <TableRow key={item.id}>
        <TableCell><button aria-pressed={item.selected} onClick={item.toggleSelected}>{item.id}</button>
          <button aria-expanded={item.expanded} onClick={item.toggleExpanded}>Details {item.id}</button>
        </TableCell>
      </TableRow>)}
    </TableBody>}
  </Table>);
  await user.click(screen.getByText("Sort"));
  expect(sort).toHaveBeenCalledWith([{ key: "key", direction: "asc" }]);
  expect(screen.getAllByRole("button")[1]?.textContent).toBe("b");
  for (const key of ["a", "b"]) {
    await user.click(screen.getByText(key));
    await user.click(screen.getByText("Details " + key));
    expect(screen.getByText(key).getAttribute("aria-pressed")).toBe(String(key === "a"));
    expect(screen.getByText("Details " + key).getAttribute("aria-expanded")).toBe(String(key === "b"));
  }
});

it("retains a keyed selection while toggling sorting and forwards native attributes", async () => {
  const user = userEvent.setup();
  const ref = React.createRef<HTMLTableElement>();
  const preview = (enabled: boolean) => <Table ref={ref} dir="rtl" model={tableModel({
    rows: [{ id: "B" }, { id: "A" }], getRowId: row => row.id,
    columns: [{ key: "id", header: "ID", sortable: true, cell: row => row.id }],
    selection: selection(), sorting: sorting({ enabled, value: [{ key: "id", direction: "asc" }] }),
  })} />;
  const view = render(preview(true));
  const table = ref.current!;
  expect(table.dir).toBe("rtl");
  expect(table.tBodies[0]!.rows[0]!.textContent).toBe("A");
  const box = screen.getByLabelText("Select A");
  await user.click(box);
  view.rerender(preview(false));
  expect(table.tBodies[0]!.rows[0]!.textContent).toBe("B");
  expect(screen.getByLabelText("Select A")).toBe(box);
  expect(box.getAttribute("aria-checked")).toBe("true");
  view.rerender(preview(true));
  expect(table.tBodies[0]!.rows[0]!.textContent).toBe("A");
});

it("renders native markup synchronously on the server", () => {
  const html = renderToStaticMarkup(<Table><TableBody><TableRow><TableCell>Server value</TableCell></TableRow></TableBody></Table>);
  expect(html).toContain("<table ");
  expect(html).toContain(">Server value</td>");
});
