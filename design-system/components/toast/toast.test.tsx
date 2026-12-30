import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "@/components/ui/toast";

function Trigger() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.add({ title: "Printed 23 labels", description: "Sent to the print queue.", timeout: 0 })}>
      Print
    </button>
  );
}

function Example({ labels }: { labels?: { close?: string; viewport?: string } }) {
  return (
    <ToastProvider labels={labels}>
      <Trigger />
    </ToastProvider>
  );
}

describe("Toast keyboard", () => {
  it("keeps the project's single viewport and labels when an example includes its own provider", async () => {
    const user = userEvent.setup();
    render(<ToastProvider labels={{ close: "닫기", viewport: "알림" }}><Example /></ToastProvider>);
    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog", { name: "Printed 23 labels" });
    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    await user.keyboard("{F6}");
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "알림" }));
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "닫기" }));
  });

  it("adds a toast from the keyboard, reaches it with F6 and Tab, and dismisses it with Escape", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.keyboard("{Enter}");
    const toast = await screen.findByRole("dialog", { name: "Printed 23 labels" });

    await user.keyboard("{F6}");
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "Notifications" }));
    await user.tab();
    expect(document.activeElement).toBe(toast);

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Printed 23 labels" })).toBeNull());
  });

  it("closes with Enter on the close button", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog", { name: "Printed 23 labels" });
    await user.keyboard("{F6}");
    await user.tab();
    await user.tab();
    const close = document.activeElement as HTMLElement;
    expect(close.tagName).toBe("BUTTON");
    expect(close.getAttribute("aria-label")).toBeTruthy();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Printed 23 labels" })).toBeNull());
  });

  it("shows a focus ring on the toast and its close button, and takes the viewport name from labels", async () => {
    const user = userEvent.setup();
    render(<Example labels={{ close: "닫기", viewport: "알림" }} />);
    await user.tab();
    await user.keyboard("{Enter}");
    const toast = await screen.findByRole("dialog", { name: "Printed 23 labels" });
    await user.keyboard("{F6}");
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "알림" }));
    await user.tab();
    expect(document.activeElement).toBe(toast);
    const region = screen.getByRole("region", { name: "알림" });
    expect(region.className).toContain("max-h-dvh");
    expect(region.className).toContain("overflow-y-auto");
    expect(toast.className).toContain("shrink-0");
    expect(toast.className).toContain("pointer-events-auto");
    expect(toast.className).toContain("focus-visible:outline-focus");
    await user.tab();
    const close = screen.getByRole("button", { name: "닫기" });
    expect(document.activeElement).toBe(close);
    // color.focus is only 2.9:1 on the inverted surface in dark mode; the inverse text color is checked at 4.5:1.
    expect(close.className).toContain("focus-visible:outline-fg-inverse");
    expect(close.className).not.toContain("outline-focus");
    expect(close.textContent).toBe(""); // an inline SVG, not a text glyph
  });
});

describe("Toast stack", () => {
  function Many({ count }: { count: number }) {
    const toast = useToast();
    return <button type="button" onClick={() => { for (let i = 1; i <= count; i++) toast.add({ title: `Saved ${i}`, timeout: 0 }); }}>Save all</button>;
  }

  it("hides the toasts over the limit, which Base UI makes inert, and shows them again as newer ones close", async () => {
    const user = userEvent.setup();
    render(<ToastProvider><Many count={4} /></ToastProvider>);
    await user.click(screen.getByRole("button", { name: "Save all" }));
    const oldest = (await screen.findByText("Saved 1")).closest<HTMLElement>("[data-slot=toast]")!;
    expect(oldest.hasAttribute("data-limited")).toBe(true);
    expect(oldest.classList.contains("data-limited:hidden")).toBe(true);
    // Base UI hides the close buttons from screen readers until the viewport has focus or the pointer.
    await user.click(screen.getAllByLabelText("Close")[0]);
    await waitFor(() => expect(oldest.hasAttribute("data-limited")).toBe(false));
  });
});

describe("Toast action", () => {
  it("shows the button from actionProps before the close button and runs it from the keyboard", async () => {
    const user = userEvent.setup();
    const undo = vi.fn();
    function Remove() {
      const toast = useToast();
      return (
        <button type="button" onClick={() => {
          const id = toast.add({ title: "File deleted", timeout: 0, actionProps: { children: "Undo", onClick: () => { undo(); toast.close(id); } } });
        }}>
          Delete
        </button>
      );
    }
    render(<ToastProvider><Remove /></ToastProvider>);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await screen.findByRole("dialog", { name: "File deleted" });
    await user.keyboard("{F6}");
    await user.tab();
    await user.tab();
    const action = screen.getByRole("button", { name: "Undo" });
    expect(document.activeElement).toBe(action);
    await user.keyboard("{Enter}");
    expect(undo).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "File deleted" })).toBeNull());
  });

  it("leaves the button out when there is no action", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole("button", { name: "Print" }));
    const toast = await screen.findByRole("dialog", { name: "Printed 23 labels" });
    expect(toast.querySelectorAll("button")).toHaveLength(1);
  });
});

it("keeps the close button in the accessibility tree while the pointer is elsewhere", async () => {
  function Add() {
    const toast = useToast();
    return <button onClick={() => toast.add({ title: "Saved" })}>Add</button>;
  }
  render(<ToastProvider><Add /></ToastProvider>);
  await userEvent.setup().click(screen.getByRole("button", { name: "Add" }));
  expect(await screen.findByRole("button", { name: "Close" })).toBeTruthy();
});

it("positions the single viewport at the outer provider", () => {
  render(<ToastProvider position="top-center"><ToastProvider><Trigger /></ToastProvider></ToastProvider>);
  expect(document.querySelectorAll('[data-position="top-center"]')).toHaveLength(1);
});
