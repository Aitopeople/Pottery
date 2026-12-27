import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Expandable, Expanded } from "./table.stories";

describe("Table alignment", () => {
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
