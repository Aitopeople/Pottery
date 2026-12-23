import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  it("leaves Base UI's focus guards as they are and tabs out to the adjacent control", async () => {
    const user = userEvent.setup();
    render(<>
      <button>Before</button>
      <Example />
      <button>After</button>
    </>);
    const trigger = screen.getByRole("button", { name: "Order actions" });
    for (const shift of [false, true]) {
      trigger.focus();
      await user.keyboard("{Enter}");
      await screen.findByRole("menu");
      // Two each around the trigger, the portal's place in the page and the popup's content.
      const guards = document.querySelectorAll("[data-base-ui-focus-guard]");
      expect(guards).toHaveLength(6);
      for (const guard of guards) expect(guard.matches('[tabindex="0"][aria-hidden="true"]')).toBe(true);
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

it("keeps a danger item red while it is highlighted", async () => {
  const user = userEvent.setup();
  render(<Example />);
  await user.click(screen.getByRole("button", { name: "Order actions" }));
  const danger = await screen.findByRole("menuitem", { name: "Cancel order" });
  expect(danger.className).not.toMatch(/data-highlighted:(bg|text)-primary/);
  expect(danger.classList.contains("data-highlighted:bg-danger-subtle")).toBe(true);
  expect(screen.getByRole("menuitem", { name: "Duplicate" }).classList.contains("data-highlighted:text-primary-fg")).toBe(true);
});

function ViewMenu({ onSort = () => {}, onHide = () => {}, onMove = () => {} }: { onSort?: (value: string) => void; onHide?: (hidden: boolean) => void; onMove?: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>View</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuCheckboxItem onCheckedChange={(checked) => onHide(checked)}>Hide completed</DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup aria-label="Sort by" defaultValue="name" onValueChange={(value: string) => onSort(value)}>
          <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="date">Date</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem onClick={onMove}>Archive</DropdownMenuItem>
            <DropdownMenuItem>Drafts</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

describe("DropdownMenu choices and submenus", () => {
  async function open(user: ReturnType<typeof userEvent.setup>) {
    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("menuitemcheckbox", { name: "Hide completed" })));
  }

  it("toggles a checkbox item and picks one radio item, keeping the menu open", async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    const onHide = vi.fn();
    render(<ViewMenu onSort={onSort} onHide={onHide} />);
    await open(user);
    const hide = screen.getByRole("menuitemcheckbox", { name: "Hide completed" });
    expect(hide.getAttribute("aria-checked")).toBe("false");
    await user.keyboard("{Enter}");
    expect(hide.getAttribute("aria-checked")).toBe("true");
    expect(onHide).toHaveBeenLastCalledWith(true);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "Date" }));
    await user.keyboard(" ");
    expect(onSort).toHaveBeenLastCalledWith("date");
    expect(screen.getAllByRole("menuitemradio").map((o) => o.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    expect(screen.getByRole("group", { name: "Sort by" })).toBeTruthy();
    expect(screen.getByRole("menu")).toBeTruthy();
  });

  it("opens a submenu with ArrowRight, returns with ArrowLeft, and closes every menu after an action", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<ViewMenu onMove={onMove} />);
    await open(user);
    await user.keyboard("{End}");
    const trigger = screen.getByRole("menuitem", { name: "Move to" });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    // Twice: the way back in after closing it has to work too.
    for (let i = 0; i < 2; i++) {
      await user.keyboard("{ArrowRight}");
      await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Archive" })));
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(document.querySelectorAll('[data-base-ui-focus-guard]:not([tabindex="0"][aria-hidden="true"])')).toHaveLength(0);
      if (i === 0) {
        await user.keyboard("{ArrowLeft}");
        await waitFor(() => expect(document.activeElement).toBe(trigger));
        await waitFor(() => expect(screen.queryByRole("menuitem", { name: "Archive" })).toBeNull());
      }
    }
    await user.keyboard("{Enter}");
    expect(onMove).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "View" }));
  });
});
