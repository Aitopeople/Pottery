import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Tooltip } from "@/components/ui/tooltip";

describe("Tooltip keyboard", () => {
  it("shows on keyboard focus, hides with Escape, and leaves the trigger working", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Tooltip content="Print labels">
        <button type="button" aria-label="Print labels" onClick={onClick}>
          P
        </button>
      </Tooltip>,
    );
    const popup = () => document.querySelector("[data-slot=tooltip]");
    expect(popup()).toBeNull();
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Print labels" });
    expect(document.activeElement).toBe(trigger);
    await waitFor(() => expect(popup()?.textContent).toBe("Print labels"));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(popup()).toBeNull());
    expect(document.activeElement).toBe(trigger);

    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Tooltip delay", () => {
  const popup = (text: string) => [...document.querySelectorAll("[data-slot=tooltip]")].find((el) => el.textContent === text && !el.hasAttribute("data-ending-style"));
  const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)));

  it("waits for the first tooltip only: the next one shows at once and replaces it", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Tooltip content="Copy it" delay={150}><button type="button">Copy</button></Tooltip>
        <Tooltip content="Print it" delay={150}><button type="button">Print</button></Tooltip>
      </>,
    );
    // Let the group forget any tooltip an earlier test closed.
    await wait(450);
    await user.hover(screen.getByRole("button", { name: "Copy" }));
    expect(popup("Copy it")).toBeUndefined();
    await waitFor(() => expect(popup("Copy it")).toBeTruthy());

    await user.hover(screen.getByRole("button", { name: "Print" }));
    expect(popup("Print it")?.hasAttribute("data-instant")).toBe(true);
    await waitFor(() => expect(popup("Copy it")).toBeUndefined());

    await user.unhover(screen.getByRole("button", { name: "Print" }));
    await waitFor(() => expect(popup("Print it")).toBeUndefined());
    await wait(450);
    await user.hover(screen.getByRole("button", { name: "Copy" }));
    expect(popup("Copy it")).toBeUndefined();
  });

  it("starts over after an open tooltip is removed from the page", async () => {
    const user = userEvent.setup();
    const view = (first: boolean) => (
      <>
        {first && <Tooltip content="Copy it" delay={50}><button type="button">Copy</button></Tooltip>}
        <Tooltip content="Print it" delay={50}><button type="button">Print</button></Tooltip>
      </>
    );
    const { rerender } = render(view(true));
    await wait(450);
    await user.hover(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(popup("Copy it")).toBeTruthy());
    rerender(view(false));
    await wait(450);
    await user.hover(screen.getByRole("button", { name: "Print" }));
    expect(popup("Print it")).toBeUndefined();
    await waitFor(() => expect(popup("Print it")).toBeTruthy());
  });
});
