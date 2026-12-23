import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { PotteryProvider } from "@/components/ui/pottery-provider";
import { createFormat } from "@/lib/format";
import { renderStory, type StoryModule } from "../../test/stories.tsx";
import { contentIn, noMatch, type Row } from "./content";
import { ListPage } from "./page";
import * as stories from "./page.stories";
import { DetailExample } from "./parts/DetailExample";
import { InvoiceGroups } from "./parts/InvoiceGroups";
import { TimeSheet } from "./parts/TimeSheet";

const content = contentIn(createFormat());
const records: Row[] = (["paid", "shipping", "paid", "paid"] as const).map((status, i) => ({
  ...content.rows[i], id: `ref-${i}`, customer: i === 3 ? "Other" : "Lee", company: undefined, status,
}));
const list = { ...stories, Case: { args: { content: { ...content, rows: records, defaultSort: undefined }, pageSize: 1 } } } as StoryModule;

afterEach(() => history.replaceState(null, "", "/"));

it("keeps the original interactions and loads sparse adaptations without targeting absent controls", async () => {
  for (const story of [stories.RowActions, stories.BulkSelection, stories.Sorted]) expect(story.flow).toBeTypeOf("function");
  try {
    for (const count of [0, 1]) {
      vi.resetModules();
      vi.doMock("./content", () => ({
        contentIn: () => ({ ...content, rows: records.slice(0, count), rowActions: [], bulkActions: [] }),
        noMatch: "absent", longRowsIn: () => [],
      }));
      const adapted = await import("./page.stories");
      expect(adapted.RowActions.flow).toBeUndefined();
      expect(adapted.BulkSelection.flow).toBeUndefined();
      expect(adapted.Loading.args.status).toBe("loading");
      expect(adapted.ErrorRetry.args.status).toBe("error");
    }
  } finally {
    vi.doUnmock("./content");
    vi.resetModules();
  }
});

it("keeps the search scope available after typing", async () => {
  const user = userEvent.setup();
  renderStory(list, "Case");
  const input = screen.getByRole("searchbox", { name: "Search orders" });
  await user.type(input, "Lee");
  const hint = screen.getByText(content.text.searchPlaceholder);
  expect(input.getAttribute("aria-describedby")).toBe(hint.id);
  expect(hint.id).not.toBe("");
});

it("counts the intersection of search and status before paging", () => {
  history.replaceState(null, "", "/?q=lee&status=paid&page=2");
  renderStory(list, "Case");
  expect(screen.getAllByText("2 orders").length).toBeGreaterThan(0);
  expect(screen.getByText("ref-2")).toBeTruthy();
  expect(screen.queryByText("ref-0")).toBeNull();
});

it("clears both filters and resets the page after an empty intersection", async () => {
  const user = userEvent.setup();
  history.replaceState(null, "", "/?q=other&status=shipping&page=2");
  renderStory(list, "Case");
  expect(screen.getAllByText("0 orders").length).toBeGreaterThan(0);
  await user.click(screen.getByRole("button", { name: "Clear search and filter" }));
  expect(await screen.findByText("ref-0")).toBeTruthy();
  expect(screen.getByText("4 orders")).toBeTruthy();
});

it("writes the page and its examples in the page's language, with no preview", () => {
  document.documentElement.lang = "ko";
  try {
    const page = render(<PotteryProvider timeZone="Asia/Seoul"><ListPage /></PotteryProvider>);
    for (const text of ["주문 등록", "배송 중", "12월 7일 (월) 오후 12:50", "9,900원"]) expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    expect(screen.getByRole("searchbox", { name: "주문 검색" })).toBeTruthy();
    const examples = [
      <ListPage key="error" status="error" />, <ListPage key="empty" defaultQuery={noMatch} />, <InvoiceGroups key="groups" />,
      <TimeSheet key="time" />, <DetailExample key="invoices" kind="invoices" />, <DetailExample key="customers" kind="customers" />,
    ];
    for (const next of [null, ...examples]) {
      if (next) page.rerender(next);
      // Record numbers and the time sheet's owners are data.
      const words = Array.from(page.container.querySelectorAll("*"), (node) => [node.getAttribute("aria-label"), node.getAttribute("placeholder")]).flat();
      const shown = [page.container.textContent, ...words].join(" ").replace(/\b(ORD|INV|CUS)-[\d-]+|Studio|Design|Research/g, "");
      expect(shown.match(/[A-Za-z]{3,}/g)).toBeNull();
    }
  } finally {
    document.documentElement.lang = "";
  }
});
