import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "@/components/ui/card";
import { Fieldset, FieldsetLegend } from "@/components/ui/fieldset";
import { Item } from "@/components/ui/item";
import { SearchPanel } from "@/components/ui/search-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

describe("surface boundaries", () => {
  it("keeps the historical appearance for callers that omit variant", () => {
    render(<><Card>Plan</Card><Item>Contact</Item><Fieldset><FieldsetLegend>Address</FieldsetLegend></Fieldset><SearchPanel /></>);
    expect(screen.getByText("Plan").classList.contains("border")).toBe(true);
    expect(screen.getByText("Plan").classList.contains("shadow-sm")).toBe(true);
    expect(screen.getByText("Contact").dataset.variant).toBe("outlined");
    expect(screen.getByRole("group").classList.contains("border")).toBe(true);
    expect(screen.getByRole("search").classList.contains("border")).toBe(true);
  });

  it.each([
    ["flat", [], ["border", "bg-surface-subtle", "shadow-sm", "shadow-md", "shadow-drag", "p-lg"]],
    ["filled", ["bg-surface-subtle"], ["border", "shadow-sm", "shadow-md", "shadow-drag"]],
    ["outlined", ["border-line"], ["shadow-sm", "shadow-md", "shadow-drag"]],
    ["elevated", ["bg-surface-floating", "shadow-drag"], ["border-line", "shadow-sm"]],
  ] as const)("uses only the intended cues for %s cards", (variant, required, excluded) => {
    render(<Card variant={variant} className="grow">Report</Card>);
    const card = screen.getByText("Report");
    expect(card.hasAttribute("variant")).toBe(false);
    for (const cls of ["grow", ...required]) expect(card.classList.contains(cls)).toBe(true);
    for (const cls of excluded) expect(card.classList.contains(cls)).toBe(false);
  });

  it("keeps the row element when a muted item replaces a plain one", () => {
    const { rerender } = render(<Item variant="plain">Contact</Item>);
    const row = screen.getByText("Contact");
    expect(row.classList.contains("py-sm")).toBe(true);
    rerender(<Item variant="muted">Contact</Item>);
    expect(row.classList.contains("bg-surface-subtle")).toBe(true);
    expect(row.classList.contains("border")).toBe(false);
    expect(row.hasAttribute("variant")).toBe(false);
  });

  it("keeps group names and the search landmark without a frame", () => {
    render(<><Fieldset variant="plain"><FieldsetLegend>Address</FieldsetLegend></Fieldset><SearchPanel variant="filled" /></>);
    const group = screen.getByRole("group", { name: "Address" });
    expect(group.classList.contains("border")).toBe(false);
    const panel = screen.getByRole("search", { name: "Search filters" });
    expect(panel.classList.contains("border")).toBe(false);
    expect(panel.classList.contains("bg-surface-subtle")).toBe(true);
  });

  it("separates the decorative row rule from the selected edge", () => {
    render(
      <Table aria-label="Orders">
        <TableHeader><TableRow><TableHead>Order</TableHead></TableRow></TableHeader>
        <TableBody><TableRow selected><TableCell>One</TableCell></TableRow></TableBody>
      </Table>,
    );
    // The header is set apart by its background, so its rule stays as quiet as the rows'.
    const head = screen.getByRole("columnheader").closest("thead")!;
    expect(head.classList.contains("bg-(--table-tint,var(--color-surface-subtle))")).toBe(true);
    expect(head.classList.contains("border-line-subtle")).toBe(true);
    expect(head.className).not.toMatch(/border-line(?!-)/);
    const row = screen.getByRole("row", { name: "One" });
    expect(row.classList.contains("border-line-subtle")).toBe(true);
    expect(row.hasAttribute("data-selected")).toBe(true);
    expect(row.className).toContain("border-s-line-interactive");
  });
});
