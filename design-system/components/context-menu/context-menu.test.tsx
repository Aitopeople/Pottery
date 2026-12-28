import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "@/components/ui/context-menu";

function Example({ onCopy = () => {} }: { onCopy?: () => void }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger>Right-click here</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={onCopy}>Copy</ContextMenuItem>
        <ContextMenuItem>Open in new tab</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">Delete</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

describe("ContextMenu keyboard", () => {
  it("moves through items with the arrow keys once open and runs one with Enter", async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    render(<Example onCopy={onCopy} />);
    await user.pointer({ keys: "[MouseRight]", target: screen.getByText("Right-click here") });
    await screen.findByRole("menu");
    await user.keyboard("{ArrowDown}");
    const copy = screen.getByRole("menuitem", { name: "Copy" });
    await waitFor(() => expect(document.activeElement).toBe(copy));
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Open in new tab" }));
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Delete" }));
    await user.keyboard("{ArrowUp}");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Open in new tab" }));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(copy);
    await user.keyboard("{Enter}");
    expect(onCopy).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("closes with Escape", async () => {
    const user = userEvent.setup();
    const onCopy = vi.fn();
    render(<Example onCopy={onCopy} />);
    await user.pointer({ keys: "[MouseRight]", target: screen.getByText("Right-click here") });
    await screen.findByRole("menu");
    // The empty guards Base UI traps Tab with stay hidden from screen readers.
    const guards = document.querySelectorAll("[data-base-ui-focus-guard]");
    expect(guards.length).toBeGreaterThan(0);
    for (const guard of guards) expect(guard.matches('[tabindex="0"][aria-hidden="true"]')).toBe(true);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(onCopy).not.toHaveBeenCalled();
  });
});
