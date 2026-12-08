import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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
