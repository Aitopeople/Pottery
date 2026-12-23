import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createFormat, formatMoney } from "@/lib/format";
import { contentIn as billingIn } from "./billing-page/content";
import { InvoiceTable } from "./billing-page/parts/InvoiceTable";
import { downloadLabel, invoiceStatusLabels } from "./billing-page/parts/words";
import { contentIn as ordersIn } from "./list-page/content";
import { ResponsiveRecords } from "./shared/parts/ResponsiveRecords";
import { ListPage } from "./list-page/page";
import { contentIn as returnsIn } from "./queue-page/content";
import { QueuePage } from "./queue-page/page";
import type { MoveResult } from "./queue-page/parts/types";

const f = createFormat();
const billing = billingIn(f);
const orders = ordersIn(f);
const returns = returnsIn(f);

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
  expect(first.querySelector('[data-slot="card"]')).toBeNull();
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

it("keeps the active search input and its caret when results refresh with a detail loader", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<ListPage />);
  const search = screen.getByRole("searchbox") as HTMLInputElement;
  await user.type(search, "OR");
  rerender(<ListPage fetching />);
  expect(document.activeElement).toBe(search);
  await user.keyboard("D");
  rerender(<ListPage />);
  expect(document.activeElement).toBe(search);
  expect(search.value).toBe("ORD");
  expect(search.selectionStart).toBe(3);
});

it("returns from order details to the same filtered page, selection and keyboard target", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("scrollTo", vi.fn());
  history.replaceState(null, "", "/?q=ORD&page=2");
  render(<ListPage pageSize={2} />);
  const id = orders.rows[2].id;
  const trigger = () => screen.getByRole("button", { name: id });
  const select = () => screen.getByRole("checkbox", { name: "Select " + id });
  await user.click(select());
  trigger().focus();
  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: id }));
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Back to list" }));
  await user.keyboard("{Enter}");
  await waitFor(() => expect(document.activeElement).toBe(trigger()));
  expect(select().getAttribute("aria-checked")).toBe("true");
  expect(Object.fromEntries(new URLSearchParams(location.search))).toEqual({ q: "ORD", page: "2" });
});

it("keeps invoice amounts, statuses, pagination and the correct download on either side of a resize", async () => {
  const user = userEvent.setup();
  const onDownload = vi.fn();
  render(<InvoiceTable invoices={billing.invoices} currency={billing.currency.code} pageSize={1}
    empty={{ title: "Empty", description: "" }} onDownload={onDownload} />);
  const [first, next] = billing.invoices;
  const list = within(screen.getByRole("list", { name: "Invoices" }));
  expect(list.getByText(f.money(first.amount, billing.currency.code)).closest("details")).toBeNull();
  expect(list.getByText(invoiceStatusLabels(f)[first.status]).closest("details")).toBeNull();
  expect(list.getByText("Period").closest("details")).toBeNull();
  await user.click(screen.getByRole("button", { name: /Next page/i }));
  const download = () => screen.getByRole("button", { name: downloadLabel(f, next.number) });
  await user.click(download());
  expect(onDownload.mock.calls).toEqual([[next]]);
  resize(800);
  expect(document.activeElement).toBe(download());
  expect(screen.getByRole("table", { name: "Invoices" }).contains(download())).toBe(true);
});

it("ignores a previous download after access is withdrawn and re-granted", async () => {
  let finish!: () => void;
  const props = { invoices: billing.invoices, currency: billing.currency.code, empty: { title: "Empty", description: "" } };
  const onDownload = () => new Promise<void>(resolve => { finish = resolve; });
  const view = render(<InvoiceTable {...props} onDownload={onDownload} />);
  await userEvent.setup().click(screen.getByRole("button", { name: downloadLabel(f, billing.invoices[0].number) }));
  view.rerender(<InvoiceTable {...props} />);
  view.rerender(<InvoiceTable {...props} onDownload={onDownload} />);
  await act(async () => finish());
  expect(screen.queryByText(/Download started|Preparing/)).toBeNull();
});

it("locks a pending download across layout changes and retries the same invoice after rejection", async () => {
  const user = userEvent.setup();
  let fail!: () => void;
  const onDownload = vi.fn().mockImplementationOnce(() => new Promise<void>((_, reject) => { fail = reject; })).mockResolvedValue(undefined);
  render(<InvoiceTable invoices={billing.invoices} currency={billing.currency.code} pageSize={1}
    empty={{ title: "Empty", description: "" }} onDownload={onDownload} />);
  const [first] = billing.invoices;
  const download = () => screen.getByRole("button", { name: downloadLabel(f, first.number) });
  download().focus();
  await user.keyboard("{Enter}{Enter}");
  resize(800);
  expect(download().getAttribute("aria-busy")).toBe("true");
  await user.keyboard("{Enter}");
  expect(onDownload).toHaveBeenCalledOnce();
  await act(async () => fail());
  expect(screen.getByRole("alert").textContent).toContain(first.number);
  expect(document.activeElement).toBe(download());
  await user.keyboard("{Enter}");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(onDownload.mock.calls).toEqual([[first], [first]]);
  expect(screen.getByText(/Download started/).textContent).toContain(first.number);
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

it.each([360, 800])("retries only the failed ID from a two-page selection and returns to a row at %ipx", async size => {
  const user = userEvent.setup();
  resize(size);
  const onMove = vi.fn(async (ids: string[]) => ({
    moved: ids.slice(0, 1), failed: ids.slice(1).map(id => ({ id, reason: "Unavailable" })),
  }));
  render(<QueuePage pageSize={1} onMove={onMove} />);
  const pick = async () => {
    const [box] = choices();
    const id = box.getAttribute("aria-label")!.slice("Select ".length);
    box.focus();
    await user.keyboard(" ");
    return id;
  };
  const first = await pick();
  screen.getByRole("button", { name: "Next page" }).focus();
  await user.keyboard("{Enter}");
  const second = await pick();
  expect(second).not.toBe(first);
  screen.getByRole("button", { name: returns.moves[0].label(2) }).focus();
  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(await screen.findByRole("button", { name: "Try again" }));
  await user.keyboard("{Enter}");
  expect(onMove.mock.calls.map(([ids]) => ids)).toEqual([[first, second], [second]]);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Dismiss" }));
  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(choices()[0]);
  expect(screen.queryByRole("button", { name: "Clear selection" })).toBeNull();
});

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
