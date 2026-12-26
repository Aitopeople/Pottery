import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { PotteryProvider } from "@/components/ui/pottery-provider";
import { createFormat } from "@/lib/format";
import { contentIn, longRowsIn } from "./content";
import { QueuePage } from "./page";
import { QueueSearch, type QueueFilters } from "./parts/QueueSearch";
import { sampleQueue } from "./parts/sampleQueue";

it("blocks over-limit searches, then accepts exactly 100 distinct IDs", async () => {
  const user = userEvent.setup();
  const search = vi.fn();
  function Example() {
    const [value, setValue] = useState<QueueFilters>({ q: "", ids: [], basis: "", from: "", to: "" });
    return (
      <QueueSearch
        value={value}
        onChange={setValue}
        onSearch={() => search(value.ids)}
        onReset={() => setValue({ ...value, ids: [] })}
        bases={[]}
        text={{ period: "Period", ids: { label: "IDs", placeholder: "" }, keyword: { label: "Name", placeholder: "" } }}
      />
    );
  }
  render(<Example />);
  const ids = Array.from({ length: 100 }, (_, i) => String(i));
  const toggle = screen.getByRole("button", { name: "Date and IDs" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  await user.click(toggle);
  const input = screen.getByRole("textbox", { name: "IDs" });
  const submit = screen.getByRole("button", { name: "Search" });
  fireEvent.change(input, { target: { value: [...ids, "100"].join(",") } });
  await user.click(submit);
  expect(search).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(input);
  expect(input.getAttribute("aria-invalid")).toBe("true");
  fireEvent.change(input, { target: { value: [...ids, "0"].join(",") } });
  await user.click(submit);
  expect(search).toHaveBeenCalledWith(ids);
});

it("writes the page in the page's language, with no preview", () => {
  document.documentElement.lang = "ko";
  try {
    const { container } = render(<PotteryProvider timeZone="Asia/Seoul"><QueuePage defaultSearchExpanded /></PotteryProvider>);
    for (const name of ["목록 바로가기", "검색", "초기화"]) expect(screen.getByRole("button", { name })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /^요청 접수\s*\d+$/ })).toBeTruthy();
    expect(screen.getAllByText(/^12월 \d+일 \(.\) 오[전후] \d+:\d\d$/).length).toBeGreaterThan(0);
    const words = Array.from(container.querySelectorAll("*"), (node) => [node.getAttribute("aria-label"), node.getAttribute("placeholder")]).flat();
    // Record numbers are data.
    const shown = [container.textContent, ...words].join(" ").replace(/\b(RT|ORD)-[\d-]+/g, "");
    expect(shown.match(/[A-Za-z]{3,}/g)).toBeNull();
  } finally {
    document.documentElement.lang = "";
  }
});

it("searches a period by the day shown in the reader's time zone", () => {
  const f = createFormat({ locale: "en" });
  // 00:30 on December 8 in Seoul is still December 7 in London.
  const rows = [{ ...longRowsIn(f)[0], requestedAt: new Date("2026-12-07T15:30:00Z") }];
  const on = (day: string, timeZone: string) =>
    sampleQueue(contentIn(f), rows, { page: 1, pageSize: 10, sort: null, tab: null, filters: { q: "", ids: [], basis: "requested", from: day, to: day } }, timeZone).total;
  expect([on("2026-12-08", "Asia/Seoul"), on("2026-12-07", "Asia/Seoul")]).toEqual([1, 0]);
  expect([on("2026-12-08", "Europe/London"), on("2026-12-07", "Europe/London")]).toEqual([0, 1]);
});
