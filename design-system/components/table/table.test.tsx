import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as React from "react";
import { describe, expect, it } from "vitest";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

describe("Table alignment", () => {
  it("aligns heads left by default and right with align, with one text-align class each", () => {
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
    expect(order).toContain("text-left");
    expect(total).toContain("text-right");
    expect(total).not.toContain("text-left");
    expect(screen.getByRole("cell", { name: "₩12,000" }).className).toContain("text-right");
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
