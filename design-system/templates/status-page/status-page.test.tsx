import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PotteryProvider } from "@/components/ui/pottery-provider";
import { StatusPage } from "./page";

/** Everything the page says: its text, and the names and hints only some readers get. */
const said = () => [document.body.textContent, ...[...document.querySelectorAll("[aria-label], [placeholder]")].flatMap((n) => [n.getAttribute("aria-label"), n.getAttribute("placeholder")])].join(" ");

it("writes everything in Korean on a Korean page", () => {
  document.documentElement.lang = "ko";
  try {
    const at = new Date("2026-12-09T05:32:00Z");
    const { rerender } = render(<PotteryProvider timeZone="Asia/Seoul"><StatusPage kind="server-error" reference={{ at }} /></PotteryProvider>);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("서버에 문제가 생겼어요");
    expect(screen.getByRole("button", { name: "다시 시도" })).toBeTruthy();
    expect(screen.getByText("12월 9일 (수) 오후 2:32")).toBeTruthy();
    expect(said()).not.toMatch(/[a-z]{2}/i);
    rerender(<PotteryProvider timeZone="Asia/Seoul"><StatusPage kind="maintenance" maintenance={{ from: at, until: null }} /></PotteryProvider>);
    expect(screen.getByText("12월 9일 (수) 오후 2:32")).toBeTruthy();
    expect(said()).not.toMatch(/[a-z]{2}/i);
  } finally {
    document.documentElement.lang = "en";
  }
});
