import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { createFormat, formatMoney } from "@/lib/format";
import { contentIn } from "./content";
import { ListPage, ListView } from "./page";
import { memberExampleIn } from "./parts/MemberExample";

const f = createFormat();
const content = contentIn(f);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

function containerWidth() {
  let width = 640;
  let resize = () => {};
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return new DOMRect(0, 0, this.classList.contains("size-[1rem]") ? 16 : width, 30);
  });
  vi.stubGlobal("ResizeObserver", class {
    constructor(private measure: () => void) {}
    observe(node: HTMLElement) {
      if (node.classList.contains("size-[1rem]")) resize = this.measure;
    }
    disconnect() {}
    unobserve() {}
  });
  return (next: number) => act(() => { width = next; resize(); });
}

const rows = content.rows.slice(0, 4).map((row, i) => ({ ...row, id: "R" + i }));
const onSelect = vi.fn();
const records = { ...content, rows, defaultSort: undefined, bulkActions: [{ id: "run", label: () => "Run", onSelect }] };
const select = (id: string) => screen.getByRole("checkbox", { name: "Select " + id });

it("keeps one set of controls and restores the same checkbox, menu and sort button on resize", async () => {
  const user = userEvent.setup();
  const width = containerWidth();
  render(<ListPage content={records} responsive />);
  expect(screen.getByRole("table")).toBeTruthy();
  await user.click(select("R1"));
  select("R1").focus();
  width(639);
  expect(screen.queryByRole("table")).toBeNull();
  expect(document.activeElement).toBe(select("R1"));
  expect(select("R1").getAttribute("aria-checked")).toBe("true");
  const actions = () => screen.getByRole("button", { name: "Actions for R1" });
  actions().focus();
  width(640);
  expect(document.activeElement).toBe(actions());
  await user.keyboard("{Enter}{ArrowDown}");
  expect(document.activeElement?.getAttribute("role")).toBe("menuitem");
  await act(async () => width(360));
  expect(document.activeElement).toBe(actions());
  width(700);
  await user.click(screen.getByText("Run"));
  expect(onSelect.mock.calls).toEqual([[["R1"]]]);
  screen.getByRole("button", { name: "Total" }).focus();
  width(320);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Total" }));
  await user.keyboard("{Enter}");
  expect(location.search).toContain("sort=-total");
  expect(screen.queryByText("Run")).toBeNull();
  const search = screen.getByRole("searchbox");
  search.focus();
  width(800);
  expect(document.activeElement).toBe(search);
});

it("drops removed IDs, old pages and old searches without reviving hidden selections", async () => {
  const user = userEvent.setup();
  const width = containerWidth();
  const view = render(<ListPage content={records} responsive pageSize={2} />);
  width(360);
  await user.click(select("all on this page"));
  view.rerender(<ListPage content={records} responsive pageSize={2} fetching />);
  expect(screen.queryByText("Run")).toBeNull();
  view.rerender(<ListPage content={{ ...records, rows: rows.slice(1) }} responsive pageSize={2} />);
  expect(select("R1").getAttribute("aria-checked")).toBe("true");
  expect(select("R2").getAttribute("aria-checked")).toBe("false");
  view.rerender(<ListPage content={records} responsive pageSize={2} />);
  expect(select("R0").getAttribute("aria-checked")).toBe("false");
  await user.click(screen.getByRole("button", { name: /Next page/i }));
  expect(screen.queryByText("Run")).toBeNull();
  await user.click(select("R2"));
  await user.type(screen.getByRole("searchbox"), "R2");
  expect(screen.queryByText("Run")).toBeNull();
  await user.clear(screen.getByRole("searchbox"));
  expect(screen.queryByText("Run")).toBeNull();
});

it("shares masked fields, grade filtering and totals across layouts before pagination", async () => {
  const width = containerWidth();
  history.replaceState(null, "", "/?status=VIP");
  render(<ListView {...memberExampleIn(f)} responsive pageSize={1} />);
  for (const size of [640, 360, 700]) {
    width(size);
    const list = within(screen.getByRole(size < 640 ? "list" : "table", { name: "Members" }));
    expect(list.getByText("O***")).toBeTruthy();
    expect(list.getByText(formatMoney(331_200))).toBeTruthy();
    expect(screen.getByText(t => t.includes(formatMoney(600_800)))).toBeTruthy();
    expect(screen.queryByText("E***")).toBeNull();
  }
  await userEvent.setup().click(select("M-01"));
  width(360);
  expect(screen.getByText(t => t.startsWith("Selected") && t.includes(formatMoney(331_200)))).toBeTruthy();
  await userEvent.setup().type(screen.getByRole("searchbox"), "absent");
  expect(screen.getByText(t => t.includes(formatMoney(0)))).toBeTruthy();
});

it("retains the existing table without responsive mode", () => {
  const width = containerWidth();
  render(<ListPage content={records} />);
  width(360);
  expect(screen.getByRole("table")).toBeTruthy();
});
