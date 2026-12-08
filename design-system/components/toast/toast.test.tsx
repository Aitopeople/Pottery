import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ToastProvider, useToast } from "@/components/ui/toast";

function Trigger() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.add({ title: "Printed 23 labels", description: "Sent to the print queue.", timeout: 0 })}>
      Print
    </button>
  );
}

function Example() {
  return (
    <ToastProvider>
      <Trigger />
    </ToastProvider>
  );
}

describe("Toast keyboard", () => {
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
});
