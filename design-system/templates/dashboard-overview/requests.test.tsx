import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { createFormat } from "@/lib/format";
import { contentIn, sampleFigures, samples } from "./content";
import { DashboardOverviewPage, type OverviewData } from "./page";

const f = createFormat();
const content = contentIn(f);

it("ignores a late failure after the next period has loaded", async () => {
  const user = userEvent.setup();
  let fail!: (error: Error) => void;
  const old = new Promise<OverviewData>((_, reject) => { fail = reject; });
  const source = vi.fn().mockReturnValueOnce(old).mockReturnValue(sampleFigures(f, samples.noData));
  render(<DashboardOverviewPage source={source} />);
  await user.click(screen.getByRole("combobox", { name: "Period" }));
  await user.click(await screen.findByRole("option", { name: content.periods[1].label }));
  expect(await screen.findByText(content.empty.title)).toBeTruthy();
  await act(async () => fail(new Error("older request failed")));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByText(content.empty.title)).toBeTruthy();
});

/** Everything the page says: its text, and the names and hints only some readers get. */
const said = () => [document.body.textContent, ...[...document.querySelectorAll("[aria-label], [placeholder]")].flatMap((n) => [n.getAttribute("aria-label"), n.getAttribute("placeholder")])].join(" ");

it("writes everything in Korean on a Korean page", () => {
  document.documentElement.lang = "ko";
  try {
    const ko = createFormat({ locale: "ko" });
    render(<DashboardOverviewPage source={(filters) => sampleFigures(ko, filters)} />);
    expect(screen.getByText("12월 누적 (12월 9일까지)")).toBeTruthy();
    expect(screen.getByText(/^가장 많은 날: 12월 \d일, [\d,]+원$/)).toBeTruthy();
    expect(screen.getByRole("table", { name: "캠페인별 지출" }).textContent).toMatch(/[\d,]+원/);
    expect(said()).not.toMatch(/[a-z]{2}|₩/i);
  } finally {
    document.documentElement.lang = "en";
  }
});
