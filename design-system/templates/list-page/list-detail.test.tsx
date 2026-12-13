import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { formatDate, formatMoney } from "@/lib/format";
import { DetailExample } from "./parts/DetailExample";
import { ListDetail } from "./parts/ListDetail";

afterEach(() => {
  history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

const button = (name: string) => screen.getByRole("button", { name });
const heading = (name: string) => screen.getByRole("heading", { name });
const param = (name: string) => new URLSearchParams(location.search).get(name);

it("sums all matching invoices before pagination and reapplies every filter", async () => {
  const user = userEvent.setup();
  render(<DetailExample kind="invoices" />);
  const total = (amount: number) => expect(screen.getByRole("status").textContent).toContain(formatMoney(amount));
  total(263_400);
  await user.click(button("Next page"));
  total(263_400);
  expect(button("INV-003")).toBeTruthy();
  await user.type(screen.getByRole("searchbox"), "Alder");
  expect(param("page")).toBeNull();
  total(163_400);
  await user.click(screen.getByRole("combobox", { name: "Payment status" }));
  await user.click(await screen.findByRole("option", { name: "Unpaid" }));
  total(262_400);
  fireEvent.change(screen.getByLabelText("Due from"), { target: { value: "2026-12-04" } });
  total(189_000);
  fireEvent.change(screen.getByLabelText("Due through"), { target: { value: "2026-12-05" } });
  total(90_000);
  expect(button("INV-004")).toBeTruthy();
});

it("sorts all matching invoices by amount or due date before paging", async () => {
  const user = userEvent.setup();
  render(<DetailExample kind="invoices" />);
  const order = () => screen.getAllByRole("button", { name: /^INV-/ }).map((node) => node.textContent);
  await user.click(button("Next page"));
  await user.click(button("Amount"));
  expect(param("page")).toBeNull();
  expect(param("sort")).toBe("-total");
  expect(order()).toEqual(["INV-004", "INV-003"]);
  await user.click(button("Due"));
  expect(param("sort")).toBe("due");
  expect(order()).toEqual(["INV-001", "INV-002"]);
  await user.click(button("Due"));
  expect(param("sort")).toBe("-due");
  expect(order()).toEqual(["INV-004", "INV-003"]);
  expect(screen.getByRole("status").textContent).toContain(formatMoney(263_400));
});

it("returns from A then B in one browser Back, restoring the filtered second page, scroll and B focus", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("scrollY", 150);
  history.replaceState({ router: "keep" }, "", "/?q=INV&status=unpaid&sort=due&due=2026-12-05&page=2&project=x#invoices");
  render(<DetailExample kind="invoices" />);
  const list = location.href;
  const depth = history.length;
  button("INV-003").focus();
  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(heading("INV-003"));
  expect(screen.queryByRole("button", { name: "Due" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Amount" })).toBeNull();
  vi.stubGlobal("scrollY", 0);
  await user.click(button("Next: INV-004"));
  expect(document.activeElement).toBe(heading("INV-004"));
  expect(param("detail")).toBe("INV-004");
  expect(history.length).toBe(depth + 1);
  history.back();
  await waitFor(() => expect(document.activeElement).toBe(button("INV-004")));
  expect(window.scrollTo).toHaveBeenCalledWith({ left: 0, top: 150 });
  expect(location.href).toBe(list);
  expect(button("Due").closest("th")?.getAttribute("aria-sort")).toBe("ascending");
  expect(history.state).toEqual({ router: "keep" });
  expect(screen.getByRole("searchbox").getAttribute("value")).toBe("INV");
  expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
});

it("opens a direct customer history link and stays on this site when returning", async () => {
  const user = userEvent.setup();
  history.replaceState(null, "", "/?detail=CUS-001&project=x");
  render(<DetailExample kind="customers" />);
  expect(await screen.findByText(formatDate(new Date(2026, 11, 4)))).toBeTruthy();
  expect(screen.getByText(formatMoney(31_200))).toBeTruthy();
  await user.click(button("Next: CUS-002"));
  expect(screen.queryByText(formatMoney(31_200))).toBeNull();
  expect(await screen.findByText(formatDate(new Date(2026, 11, 1)))).toBeTruthy();
  await user.click(button("Back to list"));
  expect(location.search).toBe("?project=x");
  expect(document.activeElement).toBe(button("CUS-002"));
});

it("falls back to the list heading if the row disappears", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("scrollTo", vi.fn());
  const load = async () => "missing" as const;
  const view = (ids: string[]) => (
    <ListDetail title="Invoices" ids={ids} load={load}>
      {(trigger) => ids.map((id) => <div key={id}>{trigger(id)}</div>)}
    </ListDetail>
  );
  const { rerender } = render(view(["A"]));
  await user.click(button("A"));
  expect((await screen.findByRole("alert")).textContent).toContain("no longer available");
  rerender(view([]));
  await user.click(button("Back to list"));
  await waitFor(() => expect(heading("Invoices").contains(document.activeElement)).toBe(true));
});

it("ignores a late response after switching, shows a denial and retries only the failed record", async () => {
  const user = userEvent.setup();
  let finish!: (value: { content: string }) => void;
  const late = new Promise<{ content: string }>((resolve) => { finish = resolve; });
  let failed = false;
  const load = vi.fn(async (id: string, _signal: AbortSignal) => {
    if (id === "A") return late;
    if (id === "B") return "forbidden" as const;
    if (!failed) { failed = true; throw new Error("offline"); }
    return { content: "Recovered C" };
  });
  render(
    <ListDetail title="Invoices" ids={["A", "B", "C"]} load={load}>
      {(trigger) => <>{trigger("A")}{trigger("B")}{trigger("C")}</>}
    </ListDetail>,
  );
  await user.click(button("A"));
  expect(screen.getByRole("status").textContent).toContain("Loading details");
  await user.click(button("B"));
  expect(load.mock.calls[0][1].aborted).toBe(true);
  await act(async () => finish({ content: "Late A" }));
  expect(screen.queryByText("Late A")).toBeNull();
  expect(screen.getByRole("alert").textContent).toContain("permission");
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  await user.click(button("C"));
  await user.click(button("Try again"));
  expect(await screen.findByText("Recovered C")).toBeTruthy();
  expect(document.activeElement).toBe(heading("C"));
  expect(load.mock.calls.map(([id]) => id)).toEqual(["A", "B", "C", "C"]);
});

it("removes old content before reauthorizing the same record", async () => {
  history.replaceState(null, "", "/?detail=A");
  let deny!: (result: "forbidden") => void;
  const pending = new Promise<"forbidden">(resolve => { deny = resolve; });
  const view = render(<ListDetail title="Invoices" ids={["A"]} load={async () => ({ content: "Private A" })}>{() => null}</ListDetail>);
  expect(await screen.findByText("Private A")).toBeTruthy();
  view.rerender(<ListDetail title="Invoices" ids={["A"]} load={() => pending}>{() => null}</ListDetail>);
  expect(screen.queryByText("Private A")).toBeNull();
  await act(async () => deny("forbidden"));
  expect(screen.getByRole("alert").textContent).toContain("permission");
});

it("ignores invalid dates, defaults to overdue and excludes off-page amounts from selection", async () => {
  const user = userEvent.setup();
  history.replaceState(null, "", "/?status=typo&from=bogus&due=2026-02-31");
  render(<DetailExample kind="invoices" />);
  expect(screen.getByRole("status").textContent).toContain(formatMoney(263_400));
  await user.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
  expect(screen.getByText(t => t.startsWith("Selected") && t.includes(formatMoney(100_000)))).toBeTruthy();
  await user.click(button("Amount"));
  expect(screen.queryByText(/Selected/)).toBeNull();
});

it("keeps the invoice search while retrying a failed list, then shows the empty state", async () => {
  const user = userEvent.setup();
  const retry = vi.fn();
  history.replaceState(null, "", "/?q=missing");
  const view = render(<DetailExample kind="invoices" status="error" onRetry={retry} />);
  await user.click(button("Try again"));
  expect(retry).toHaveBeenCalledTimes(1);
  view.rerender(<DetailExample kind="invoices" status="loading" />);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByText(/No results/)).toBeNull();
  view.rerender(<DetailExample kind="invoices" />);
  expect(screen.getByText("No results for 'missing'")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain(formatMoney(0));
  expect(param("q")).toBe("missing");
});
