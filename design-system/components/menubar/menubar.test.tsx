import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarSeparator, MenubarTrigger } from "@/components/ui/menubar";

function Example({ onDisabled }: { onDisabled?: () => void }) {
  return (
    <>
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>File</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>New order</MenubarItem>
            <MenubarItem>Export</MenubarItem>
            <MenubarSeparator />
            <MenubarItem>Print</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>View</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>Compact</MenubarItem>
            <MenubarItem>Comfortable</MenubarItem>
            {onDisabled && <MenubarItem disabled onClick={onDisabled}>Archived</MenubarItem>}
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      <button type="button">After</button>
    </>
  );
}

describe("Menubar keyboard", () => {
  it("is one tab stop and moves between menus with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(screen.getByRole("menubar")).toBeTruthy();
    await user.tab();
    const file = screen.getByRole("menuitem", { name: "File" });
    const view = screen.getByRole("menuitem", { name: "View" });
    expect(document.activeElement).toBe(file);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(view);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(file);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }));
  });

  it("closes an open menu and leaves the bar with Tab and Shift+Tab, from any menu", async () => {
    const user = userEvent.setup();
    render(<><button type="button">Before</button><Example /></>);
    for (const [name, item] of [["File", "New order"], ["View", "Compact"]]) {
      for (const shift of [false, true]) {
        screen.getByRole("menuitem", { name }).focus();
        await user.keyboard("{Enter}");
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: item })));
        // Base UI's focus guards stay as it renders them.
        expect(document.querySelectorAll('[data-base-ui-focus-guard]:not([tabindex="0"][aria-hidden="true"])')).toHaveLength(0);
        await user.tab({ shift });
        await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
        expect(document.activeElement).toBe(screen.getByRole("button", { name: shift ? "Before" : "After" }));
      }
    }
  });

  it("opens a menu with Enter, moves through items, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    const file = screen.getByRole("menuitem", { name: "File" });
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    const first = screen.getByRole("menuitem", { name: "New order" });
    await waitFor(() => expect(document.activeElement).toBe(first));
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Export" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(file);
  });

  it("moves to the next menu with ArrowRight while one is open", async () => {
    const user = userEvent.setup();
    const onDisabled = vi.fn();
    render(<Example onDisabled={onDisabled} />);
    await user.tab();
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("menuitem", { name: "New order" });
    await user.keyboard("{ArrowRight}");
    await screen.findByRole("menuitem", { name: "Compact" });
    expect(screen.queryByRole("menuitem", { name: "New order" })).toBeNull();
    const disabled = screen.getByRole("menuitem", { name: "Archived" });
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    disabled.focus();
    await user.keyboard("{Enter}");
    expect(onDisabled).not.toHaveBeenCalled();
    // Escape closes the menu and returns focus to the trigger of the menu that was open.
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "View" }));
  });
});
