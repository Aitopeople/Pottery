import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

function Example({ onPrint = () => {}, onStatus = () => {} }: { onPrint?: () => void; onStatus?: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>Order actions</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={onPrint}>Print label</DropdownMenuItem>
        <DropdownMenuItem disabled onClick={onStatus}>
          Change status
        </DropdownMenuItem>
        <DropdownMenuItem>Duplicate</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">Cancel order</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

describe("DropdownMenu keyboard", () => {
  it("keeps the menu's Tab stops accessible and tabs out to the adjacent control", async () => {
    const user = userEvent.setup();
    render(<>
      <button>Before</button>
      <Example />
      <button>After</button>
      <div><span data-base-ui-focus-guard="" aria-hidden="true" tabIndex={0} data-testid="other" /></div>
    </>);
    const trigger = screen.getByRole("button", { name: "Order actions" });
    const other = screen.getByTestId("other");
    for (const shift of [false, true]) {
      trigger.focus();
      await user.keyboard("{Enter}");
      await screen.findByRole("menu");
      await waitFor(() => {
        const hidden = document.querySelectorAll('[data-base-ui-focus-guard][tabindex="0"][aria-hidden="true"]');
        expect([...hidden]).toEqual([other]);
      });
      await user.tab({ shift });
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
      if (shift) {
        expect(document.activeElement).toBe(trigger);
        await user.tab({ shift: true });
      }
      expect(document.activeElement).toBe(screen.getByRole("button", { name: shift ? "Before" : "After" }));
    }
  });

  it("opens with Enter on the first item and moves with the arrow keys, Home and End", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Order actions" });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");

    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const print = screen.getByRole("menuitem", { name: "Print label" });
    await waitFor(() => expect(document.activeElement).toBe(print));

    await user.keyboard("{End}");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Cancel order" }));
    // The separator is skipped.
    await user.keyboard("{ArrowUp}");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Duplicate" }));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(print);
    // Typeahead: a letter jumps to the next item that starts with it.
    await user.keyboard("d");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Duplicate" }));
  });

  it("does not run a disabled item", async () => {
    const user = userEvent.setup();
    const onStatus = vi.fn();
    render(<Example onStatus={onStatus} />);
    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    const status = screen.getByRole("menuitem", { name: "Change status" });
    expect(status.getAttribute("aria-disabled")).toBe("true");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Print label" })));
    // A disabled item can be highlighted, so it stays discoverable, but Enter does nothing.
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(status);
    await user.keyboard("{Enter}");
    expect(onStatus).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeNull();
  });

  it("runs an item with Enter, closes, and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onPrint = vi.fn();
    render(<Example onPrint={onPrint} />);
    await user.tab();
    const trigger = document.activeElement;
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("menu");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Print label" })));
    await user.keyboard("{Enter}");
    expect(onPrint).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(trigger);

    // Space runs the highlighted item too.
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("menu");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Print label" })));
    await user.keyboard(" ");
    expect(onPrint).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("closes with Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    const trigger = document.activeElement;
    await user.keyboard(" ");
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });
});
