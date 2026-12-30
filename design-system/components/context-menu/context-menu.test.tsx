import { ContextMenuCheckboxItem } from "@/components/ui/context-menu-check";
import { ContextMenuRadioGroup, ContextMenuRadioItem } from "@/components/ui/context-menu-radio";
import { ContextMenuSub, ContextMenuSubTrigger, ContextMenuSubContent } from "@/components/ui/context-menu-submenu";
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

it("composes independent checks, radio choices and a keyboard submenu", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(
    <ContextMenu>
      <ContextMenuTrigger>{"View"}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuCheckboxItem defaultChecked>{"Grid"}</ContextMenuCheckboxItem>
        <ContextMenuRadioGroup defaultValue="day" onValueChange={value => change(value)} aria-label={"Period"}>
          <ContextMenuRadioItem value="day">{"Day"}</ContextMenuRadioItem>
          <ContextMenuRadioItem value="week">{"Week"}</ContextMenuRadioItem>
        </ContextMenuRadioGroup>
        <ContextMenuSub>
          <ContextMenuSubTrigger>{"Zoom"}</ContextMenuSubTrigger>
          <ContextMenuSubContent><ContextMenuItem>100%</ContextMenuItem><ContextMenuItem>150%</ContextMenuItem></ContextMenuSubContent>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  );
  await user.pointer({ keys: "[MouseRight]", target: screen.getByText("View") });
  const check = await screen.findByRole("menuitemcheckbox");
  await user.click(check);
  expect(check.getAttribute("aria-checked")).toBe("false");
  const sub = screen.getByText("Zoom");
  sub.focus();
  await user.keyboard("{ArrowRight}");
  expect(await screen.findByText("150%")).toBeTruthy();
  await user.keyboard("{Escape}");
  await user.click(screen.getByText("Week"));
  expect(change).toHaveBeenCalledWith("week");
});
