import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MessageScroller } from "@/components/ui/message-scroller";

/** jsdom does no layout: give the log a scroll geometry and report a scroll, as a reader scrolling up would. */
function scrollUp(log: HTMLElement) {
  Object.defineProperty(log, "scrollHeight", { configurable: true, value: 1000 });
  Object.defineProperty(log, "clientHeight", { configurable: true, value: 200 });
  log.scrollTop = 0;
  fireEvent.scroll(log);
}

describe("MessageScroller keyboard", () => {
  it("takes focus with Tab before the controls inside the messages", async () => {
    const user = userEvent.setup();
    render(
      <MessageScroller aria-label="대화">
        <p>메시지 1</p>
        <button type="button">복사</button>
      </MessageScroller>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("log", { name: "대화" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "복사" }));
  });

  it("shows the jump button once scrolled up, and Enter scrolls back to the newest message", async () => {
    const user = userEvent.setup();
    render(
      <MessageScroller aria-label="대화">
        <p>메시지 1</p>
        <p>메시지 2</p>
      </MessageScroller>,
    );
    const log = screen.getByRole("log", { name: "대화" });
    expect(screen.queryByRole("button", { name: "Jump to new messages" })).toBeNull();
    scrollUp(log);
    const scrollTo = vi.spyOn(log, "scrollTo");
    await user.tab();
    expect(document.activeElement).toBe(log);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Jump to new messages" }));
    await user.keyboard("{Enter}");
    expect(scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: "smooth" });
  });
});
