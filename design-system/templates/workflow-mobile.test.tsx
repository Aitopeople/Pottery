import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { formatMoney } from "@/lib/format";
import { content as billing } from "./billing-page/content";
import { InvoiceTable } from "./billing-page/parts/InvoiceTable";
import { downloadLabel, invoiceStatusLabels, money } from "./billing-page/parts/words";
import { content as orders } from "./list-page/content";
import { ResponsiveRecords } from "./list-page/parts/ResponsiveRecords";
import { ListPage } from "./list-page/page";
import { content as returns } from "./queue-page/content";
import { QueuePage } from "./queue-page/page";
import type { MoveResult } from "./queue-page/parts/types";

let width = 360;
const measures = new Set<() => void>();
const resize = (next: number) => act(() => {
  width = next;
  for (const measure of [...measures]) measure();
});
beforeEach(() => {
  width = 360;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return new DOMRect(0, 0, this.classList.contains("size-[1rem]") ? 16 : width, 30);
  });
  vi.stubGlobal("ResizeObserver", class {
    constructor(private measure: () => void) {}
    observe(node: HTMLElement) {
      if (node.classList.contains("size-[1rem]")) measures.add(this.measure);
    }
    disconnect() { measures.delete(this.measure); }
    unobserve() {}
  });
});
afterEach(() => {
  measures.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

it("opens orders in lookup mode with status, amount and actions outside the disclosure", async () => {
  const user = userEvent.setup();
  const page = render(<ListPage />);
  const list = within(screen.getByRole("list", { name: "Orders" }));
  const first = list.getAllByRole("listitem")[0];
  const row = orders.rows.find(order => within(first).queryByText(order.id))!;
  const card = within(first);
  expect(card.getByText(formatMoney(row.total)).closest("details")).toBeNull();
  expect(card.getByText(orders.statuses!.find(status => status.value === row.status)!.label).closest("details")).toBeNull();
  const label = `Actions for ${row.id}`;
  await user.click(card.getByRole("button", { name: label }));
  expect(await screen.findByRole("menuitem", { name: "View order" })).toBeTruthy();
  await user.keyboard("{Escape}");
  const disclosure = card.getByText("More fields");
  expect(card.getByText(row.customer).closest("details")?.open).toBe(false);
  await user.click(disclosure);
  expect(card.getByText(row.customer).closest("details")?.open).toBe(true);
  disclosure.focus();
  resize(800);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: label }));
  page.rerender(<ListPage responsive={false} />);
  resize(360);
  expect(screen.getByRole("table", { name: "Orders" })).toBeTruthy();
});

it("keeps invoice amounts, statuses, pagination and the correct download on either side of a resize", async () => {
  const user = userEvent.setup();
  const onDownload = vi.fn();
  render(<InvoiceTable invoices={billing.invoices} currency={billing.currency.code} pageSize={1}
    empty={{ title: "Empty", description: "" }} onDownload={onDownload} />);
  const [first, next] = billing.invoices;
  const list = within(screen.getByRole("list", { name: "Invoices" }));
  expect(list.getByText(money(first.amount, billing.currency.code)).closest("details")).toBeNull();
  expect(list.getByText(invoiceStatusLabels()[first.status]).closest("details")).toBeNull();
  expect(list.getByText("Period").closest("details")?.open).toBe(false);
  await user.click(screen.getByRole("button", { name: /Next page/i }));
  const download = () => screen.getByRole("button", { name: downloadLabel(next.number) });
  await user.click(download());
  expect(onDownload.mock.calls).toEqual([[next]]);
  resize(800);
  expect(document.activeElement).toBe(download());
  expect(screen.getByRole("table", { name: "Invoices" }).contains(download())).toBe(true);
});

it("keeps the keyword, applied count and draft separate, and reveals invalid hidden IDs", async () => {
  const user = userEvent.setup();
  render(<QueuePage />);
  const more = screen.getByRole("button", { name: "Date and IDs" });
  expect(screen.getByRole("searchbox", { name: "Keyword" })).toBeTruthy();
  expect(screen.getByText("0 filters applied")).toBeTruthy();
  expect(screen.queryByRole("textbox", { name: returns.text.ids.label })).toBeNull();
  await user.click(more);
  const ids = screen.getByRole("textbox", { name: returns.text.ids.label }) as HTMLTextAreaElement;
  fireEvent.change(ids, { target: { value: "missing" } });
  await user.click(more);
  expect(screen.getByText("0 filters applied · Unapplied changes")).toBeTruthy();
  resize(800);
  expect(more.getAttribute("aria-expanded")).toBe("false");
  await user.click(screen.getByRole("button", { name: "Search" }));
  expect(screen.getByText("1 filter applied")).toBeTruthy();
  expect(more.getAttribute("aria-expanded")).toBe("false");
  await user.click(more);
  expect(ids.value).toContain("missing");
  fireEvent.change(ids, { target: { value: Array.from({ length: 101 }, (_, i) => String(i)).join(",") } });
  await user.click(more);
  await user.click(screen.getByRole("button", { name: "Search" }));
  expect(document.activeElement).toBe(ids);
  expect(ids.getAttribute("aria-invalid")).toBe("true");
  expect(location.search).toContain("missing");
  await user.click(screen.getByRole("button", { name: "Reset" }));
  expect(ids.value).toBe("");
  expect(more.getAttribute("aria-expanded")).toBe("true");
});

const choices = () => screen.getAllByRole("checkbox", { name: /^Select (?!all)/ });
const approve = () => screen.getByRole("button", { name: returns.moves[0].label(1) });
it("retires a failed move when the selection changes", async () => {
  const user = userEvent.setup();
  const onMove = vi.fn().mockRejectedValue(new Error("offline"));
  render(<QueuePage onMove={onMove} />);
  const [first, second] = choices();
  await user.click(first);
  await user.click(approve());
  expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  await user.click(second);
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  expect(onMove).toHaveBeenCalledTimes(1);
});

it("does not let a late failure select rows or steal focus from another stage", async () => {
  const user = userEvent.setup();
  let finish!: (value: MoveResult) => void;
  render(<QueuePage onMove={() => new Promise(resolve => { finish = resolve; })} />);
  await user.click(choices()[0]);
  await user.click(approve());
  const stage = screen.getByRole("tab", { name: /^Collecting/ });
  await user.click(stage);
  for (const size of [360, 800]) {
    resize(size);
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes.length).toBeGreaterThan(1);
    expect(boxes.every(box => box.hasAttribute("data-disabled"))).toBe(true);
  }
  await act(async () => finish({ moved: [], failed: [{ id: "old", reason: "Changed" }] }));
  expect(document.activeElement).toBe(stage);
  expect(screen.getAllByRole("checkbox").some(box => box.hasAttribute("data-disabled"))).toBe(false);
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Clear selection" })).toBeNull();
});

it.each([360, 800])("limits select-all changes to the current page at %ipx", async size => {
  const user = userEvent.setup();
  resize(size);
  const change = vi.fn();
  const show = (selected: string[]) => (
    <ResponsiveRecords<string> label="Orders" loadingLabel="Loading orders" sort={null} onSortChange={vi.fn()} rows={["B", "C"]}
      columns={[{ key: "id", header: "Order", cell: id => id }]} getRowId={id => id}
      selected={selected} onSelectedChange={change} />
  );
  const page = render(show(["A", "B"]));
  const all = screen.getAllByRole("checkbox")[0];
  expect(all.getAttribute("aria-checked")).toBe("mixed");
  await user.click(all);
  expect(change).toHaveBeenLastCalledWith(["A", "B", "C"]);
  page.rerender(show(["A", "B", "C"]));
  await user.click(all);
  expect(change).toHaveBeenLastCalledWith(["A"]);
});
