import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { createFormat } from "@/lib/format";
import { sampleFigures } from "./content";
import { DashboardComparisonPage } from "./page";

/** Everything the page says: its text, and the names and hints only some readers get. */
const said = () => [document.body.textContent, ...[...document.querySelectorAll("[aria-label], [placeholder]")].flatMap((n) => [n.getAttribute("aria-label"), n.getAttribute("placeholder")])].join(" ");

it("writes everything in Korean on a Korean page", () => {
  document.documentElement.lang = "ko";
  try {
    const ko = createFormat({ locale: "ko" });
    render(<DashboardComparisonPage source={(filters) => sampleFigures(ko, filters)} />);
    expect(screen.getByText("웹사이트와 모바일 앱 · 12월 누적 (12월 9일까지)")).toBeTruthy();
    expect(screen.getByText(/^차이가 가장 큰 곳: 디자인, 웹사이트 쪽이 [\d,]+원 더 많아요$/)).toBeTruthy();
    expect(screen.getByRole("table", { name: "카테고리별 비용 차이" }).textContent).toMatch(/[\d,]+원/);
    expect(said()).not.toMatch(/[a-z]{2}|₩/i);
  } finally {
    document.documentElement.lang = "en";
  }
});
