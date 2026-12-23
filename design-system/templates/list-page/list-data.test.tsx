import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { MaskedValue } from "@/components/ui/masked-value";
import { createFormat, formatMoney } from "@/lib/format";
import { contentIn, type Row } from "./content";
import { ListPage } from "./page";
import { sampleQuery } from "../shared/parts/sampleQuery";

const content = contentIn(createFormat());

afterEach(() => history.replaceState(null, "", "/"));

const sum = (rows: { total: number }[]) => rows.reduce((n, row) => n + row.total, 0);

it("keeps the VIP total tied to registered IDs and private names out of the rendered list", async () => {
  const user = userEvent.setup();
  const members = [
    { id: "M1", name: "Olivia Park", grade: "VIP" },
    { id: "M2", name: "Noah Kim", grade: "VIP" },
    { id: "M3", name: "Emma Lee", grade: "Gold" },
  ];
  const orders = [
    { member: "M1", total: 300_000 }, { member: "M2", total: 269_600 },
    { member: "M1", total: 31_200 }, { member: "M3", total: 91_000 }, { member: null, total: 15_000 },
  ];
  const rows = members.filter((m) => m.grade === "VIP").map(({ id, name }): Row => ({
    ...content.rows[0], id, company: undefined, customer: name,
    total: sum(orders.filter((order) => order.member === id)),
  }));
  expect(sum(rows)).toBe(600_800);
  const fields = content.fields.map((field) => field.key !== "customer" ? field : {
    ...field, searchable: false, sortable: false,
    cell: (row: Row) => (
      <MaskedValue name={row.id} value={row.customer} masked={row.customer[0] + "***"} onReveal={() => false} />
    ),
  });
  const { container } = render(<ListPage content={{ ...content, fields, rows }} />);
  for (const amount of [331_200, 269_600]) expect(screen.getByText(formatMoney(amount))).toBeTruthy();
  for (const m of members) expect(container.innerHTML).not.toContain(m.name);
  expect(screen.getByRole("checkbox", { name: "Select M1" })).toBeTruthy();
  expect(screen.getByText("N***")).toBeTruthy();
  const first = within(screen.getByRole("group", { name: "M1" }));
  await user.click(first.getByRole("button", { name: "Show" }));
  expect(await first.findByText(/permission/)).toBeTruthy();
  expect(container.innerHTML).not.toContain(members[0].name);
  expect(first.getByText("O***")).toBeTruthy();
});

it("keeps overdue totals across pages and restores the filtered URL on Back", async () => {
  const user = userEvent.setup();
  // Fixed cutoff. The last two are already paid and not yet due respectively.
  const rows = [40_000, 60_000, 73_400, 90_000, 12_000, 99_000].map((total, i): Row => ({
    ...content.rows[i], id: "INV-" + i, customer: i < 2 ? "Birch" : "Alder", company: undefined,
    orderedAt: new Date(2026, 11, 1 + i), status: i === 4 ? "paid" : "delayed", total,
  }));
  const link = "/?page=2&sort=-total&status=delayed&due=2026-12-06";
  history.replaceState(null, "", link);
  // The application owns the due-date parameter. It supplies only rows before the cutoff.
  const cutoff = new URLSearchParams(location.search).get("due");
  const due = rows.filter((r) => r.orderedAt < new Date(cutoff + "T00:00:00"));
  const overdue = due.filter((r) => r.status === "delayed");
  const sort = { key: "total", direction: "desc" } as const;
  const pages = [1, 2].map((page) => sampleQuery(overdue, { page, pageSize: 2, sort }));
  expect(pages.map((p) => p.total)).toEqual([4, 4]);
  expect(pages.map((p) => sum(p.rows))).toEqual([163_400, 100_000]);
  expect(sum(overdue)).toBe(263_400);
  render(<ListPage pageSize={2} content={{ ...content, rows: due }} />);
  expect(screen.getByText("INV-1")).toBeTruthy();
  expect(screen.queryByText("INV-3")).toBeNull();
  await user.type(screen.getByRole("searchbox"), "alder");
  expect(new URLSearchParams(location.search).has("page")).toBe(false);
  expect(new URLSearchParams(location.search).get("due")).toBe("2026-12-06");
  expect(screen.getByText("INV-3")).toBeTruthy();
  expect(screen.getByText(formatMoney(90_000))).toBeTruthy();
  expect(screen.getByText(formatMoney(73_400))).toBeTruthy();
  expect(screen.queryByText("INV-4")).toBeNull();
  expect(screen.queryByText("INV-5")).toBeNull();
  act(() => {
    history.replaceState(null, "", link);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(screen.getByText("INV-1")).toBeTruthy();
  expect(screen.queryByText("INV-3")).toBeNull();
});

it("preserves the search across a failed request, retry and an empty response", async () => {
  const user = userEvent.setup();
  const retry = vi.fn();
  history.replaceState(null, "", "/?q=missing");
  const view = render(<ListPage status="error" onRetry={retry} />);
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(screen.queryByText(/No results/)).toBeNull();
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledTimes(1);
  view.rerender(<ListPage status="loading" />);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByText(/No results/)).toBeNull();
  view.rerender(<ListPage />);
  expect(screen.getByText("No results for 'missing'")).toBeTruthy();
  expect(location.search).toBe("?q=missing");
});
