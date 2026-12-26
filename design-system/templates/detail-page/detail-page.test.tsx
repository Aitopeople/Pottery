import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { DetailPage } from "./page";

/** Everything the page says: its text, and the names and hints only some readers get. */
const said = () => [document.body.textContent, ...[...document.querySelectorAll("[aria-label], [placeholder]")].flatMap((n) => [n.getAttribute("aria-label"), n.getAttribute("placeholder")])].join(" ");

it("writes everything in Korean on a Korean page", () => {
  document.documentElement.lang = "ko";
  try {
    render(<ToastProvider><DetailPage transition={async (_, record) => record} /></ToastProvider>);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("김하늘");
    expect(screen.getByRole("button", { name: "이용 정지" })).toBeTruthy();
    expect(screen.getByText("2023년 3월 14일")).toBeTruthy();
    expect(document.body.textContent).toContain("2,184,500원");
    // The member's email address is all that is not Korean.
    expect(said().replace("olivia.park@example.com", "")).not.toMatch(/[a-z]{2}|₩/i);
  } finally {
    document.documentElement.lang = "en";
  }
});
