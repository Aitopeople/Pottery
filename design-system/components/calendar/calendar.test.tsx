import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ko } from "react-day-picker/locale";
import { Calendar } from "@/components/ui/calendar";

const focusedDay = () => document.activeElement?.textContent;

describe("Calendar keyboard", () => {
  it("tabs through the month buttons to the selected day, then moves by day, week and month", async () => {
    const user = userEvent.setup();
    render(<Calendar mode="single" selected={new Date(2026, 11, 7)} defaultMonth={new Date(2026, 11, 1)} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Go to the Previous Month" }));
    expect((document.activeElement as HTMLElement).className).toContain("focus-visible:outline-focus");
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Go to the Next Month" }));
    expect((document.activeElement as HTMLElement).className).toContain("focus-visible:outline-focus");
    await user.tab();
    expect(focusedDay()).toBe("7");
    await user.keyboard("{ArrowRight}");
    expect(focusedDay()).toBe("8");
    await user.keyboard("{ArrowDown}");
    expect(focusedDay()).toBe("15");
    await user.keyboard("{Home}");
    expect(focusedDay()).toBe("13"); // weeks start on Sunday in the default (en-US) locale
    await user.keyboard("{End}");
    expect(focusedDay()).toBe("19");
    await user.keyboard("{PageDown}");
    expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("January 2027");
    expect(focusedDay()).toBe("19");
    await user.keyboard("{PageUp}{ArrowLeft}");
    expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("December 2026");
    expect(focusedDay()).toBe("18");
  });

  it("selects the focused day with Enter and Space, but not a disabled day", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    // DayPicker includes “Today” in the accessible name. Keep it independent of the machine's date.
    render(<Calendar mode="single" today={new Date(2026, 11, 1)} defaultMonth={new Date(2026, 11, 1)} selected={new Date(2026, 11, 7)} onSelect={onSelect} disabled={{ dayOfWeek: [0, 6] }} />);
    await user.tab();
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowRight}{Enter}");
    expect((onSelect.mock.lastCall?.[0] as Date).getDate()).toBe(8);
    await user.keyboard("{ArrowRight} ");
    expect((onSelect.mock.lastCall?.[0] as Date).getDate()).toBe(9);
    // Saturday the 12th is disabled: arrow keys skip over it and land on Monday the 14th.
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(focusedDay()).toBe("14");
    expect(screen.getByRole("button", { name: /December 12th/ }).hasAttribute("disabled")).toBe(true);
    // The name starts with the number on the button, so speech input can say what it sees (WCAG 2.5.3).
    expect(document.activeElement?.getAttribute("aria-label")).toBe("14, Monday, December 14th, 2026");
    expect(screen.getByRole("button", { name: "1, Today, Tuesday, December 1st, 2026" })).toBeTruthy();
  });

  it("starts each day's name with its number in Korean too", () => {
    render(<Calendar locale={ko} mode="single" today={new Date(2026, 11, 1)} defaultMonth={new Date(2026, 11, 1)} />);
    expect(screen.getByRole("button", { name: "7, 2026년 12월 7일 월요일" }).textContent).toBe("7");
  });
});

describe("Calendar range styles", () => {
  it("marks the days between the ends with a class its arbitrary variants can match", () => {
    render(<Calendar mode="range" selected={{ from: new Date(2026, 11, 7), to: new Date(2026, 11, 11) }} defaultMonth={new Date(2026, 11, 1)} />);
    const cell = (n: string) => [...document.querySelectorAll("td")].find((td) => td.textContent === n)!;
    expect(cell("9").classList.contains("rdp-range-middle")).toBe(true);
    expect(cell("7").classList.contains("rdp-range-middle")).toBe(false);
    // Tailwind reads "_" inside [...] as a space: not-[.a_b] would never match the class a_b.
    const classes = [...document.querySelectorAll("[class]")].flatMap((el) => [...el.classList]);
    expect(classes.filter((c) => /\[[^\]]*_[^\]]*\]/.test(c))).toEqual([]);
  });
});
