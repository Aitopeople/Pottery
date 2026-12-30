import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

describe("MessageScroller following", () => {
  let resize: () => void;
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: () => void) { resize = callback; }
      observe() {}
      disconnect() {}
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.motion;
  });

  function setup() {
    render(<MessageScroller aria-label="대화"><p>답변</p></MessageScroller>);
    const log = screen.getByRole("log", { name: "대화" });
    return { log, scrollTo: vi.spyOn(log, "scrollTo") };
  }

  it("follows the last message as it grows, without a new message", () => {
    const { log, scrollTo } = setup();
    Object.defineProperty(log, "scrollHeight", { configurable: true, value: 1000 });
    act(() => resize());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: "auto" });
  });

  it("keeps the reader's place when a message grows after they scrolled up", () => {
    const { log, scrollTo } = setup();
    log.scrollTop = 800;
    fireEvent.scroll(log);
    scrollUp(log);
    act(() => resize());
    expect(scrollTo).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Jump to new messages" })).toBeTruthy();
  });

  it("lets a slow scroll up leave the bottom while a message grows", () => {
    const { log, scrollTo } = setup();
    Object.defineProperty(log, "scrollHeight", { configurable: true, value: 1000 });
    Object.defineProperty(log, "clientHeight", { configurable: true, value: 200 });
    log.scrollTop = 800;
    fireEvent.scroll(log);
    log.scrollTop = 792;
    fireEvent.scroll(log);
    expect(screen.queryByRole("button")).toBeNull();
    Object.defineProperty(log, "scrollHeight", { configurable: true, value: 1100 });
    act(() => resize());
    expect(scrollTo).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Jump to new messages" })).toBeTruthy();
  });

  it("jumps at once under reduced motion", async () => {
    const { log, scrollTo } = setup();
    log.scrollTop = 800;
    fireEvent.scroll(log);
    scrollUp(log);
    document.documentElement.dataset.motion = "reduce";
    await userEvent.setup().click(screen.getByRole("button", { name: "Jump to new messages" }));
    expect(document.activeElement).toBe(screen.getByRole("log"));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: "auto" });
  });
});

it("holds a keyed message steady on prepend and ignores new messages below it", () => {
  const show = (older: boolean, newer: boolean) => <MessageScroller historyKey={older ? "old" : "first"}>
    {older && <p key="old">Old</p>}<p key="first">First</p>{newer && <p key="new">New</p>}
  </MessageScroller>;
  const { rerender } = render(show(false, false));
  const log = screen.getByRole("log");
  scrollUp(log);
  const first = screen.getByText("First");
  vi.spyOn(first, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 80 - log.scrollTop, 100, 40));
  rerender(show(true, false));
  expect(log.scrollTop).toBe(80);
  rerender(show(true, true));
  expect(log.scrollTop).toBe(80);
});
