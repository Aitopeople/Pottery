import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, useCommandShortcut } from "@/components/ui/command";

const selected = () => screen.queryAllByRole("option").find((o) => o.getAttribute("aria-selected") === "true")?.textContent;

function Palette({ onSelect = () => {} }: { onSelect?: (value: string) => void }) {
  return (
    <Command label="Commands">
      <CommandInput placeholder="Search" />
      <CommandList>
        <CommandEmpty>No results</CommandEmpty>
        <CommandGroup heading="Go to">
          <CommandItem onSelect={onSelect}>Orders</CommandItem>
          <CommandItem onSelect={onSelect}>Shipping</CommandItem>
        </CommandGroup>
        <CommandGroup heading="Actions">
          <CommandItem onSelect={onSelect} disabled>
            Close month
          </CommandItem>
          <CommandItem onSelect={onSelect}>Export</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

describe("Command keyboard", () => {
  it("keeps focus in the input and moves the selection with the arrow keys, skipping disabled items", async () => {
    const user = userEvent.setup();
    render(<Palette />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
    expect(selected()).toBe("Orders");
    await user.keyboard("{ArrowDown}");
    expect(selected()).toBe("Shipping");
    await user.keyboard("{ArrowDown}");
    expect(selected()).toBe("Export");
    await user.keyboard("{ArrowDown}");
    expect(selected()).toBe("Export");
    await user.keyboard("{Home}");
    expect(selected()).toBe("Orders");
    await user.keyboard("{End}");
    expect(selected()).toBe("Export");
    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
    expect(selected()).toBe("Orders");
    await user.keyboard("{Control>}n{/Control}");
    expect(selected()).toBe("Shipping");
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
  });

  it("runs the selected item with Enter and filters as you type", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Palette onSelect={onSelect} />);
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith("Shipping");
    await user.keyboard("exp");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Export"]);
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith("Export");
    await user.keyboard("zzz");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["No results"]);
    expect(screen.getByRole("option", { name: "No results" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("CommandDialog focuses the input on open, closes with Escape and returns focus", async () => {
    const user = userEvent.setup();
    function Dialog() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open palette
          </button>
          <CommandDialog open={open} onOpenChange={setOpen} label="Palette">
            <CommandInput />
            <CommandList>
              <CommandItem>Orders</CommandItem>
            </CommandList>
          </CommandDialog>
        </>
      );
    }
    render(<Dialog />);
    await user.tab();
    const opener = screen.getByRole("button", { name: "Open palette" });
    expect(document.activeElement).toBe(opener);
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog", { name: "Palette" });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("combobox")));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it("shows a focus ring on the input and names the list from labels", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Palette />);
    await user.tab();
    expect(screen.getByRole("combobox").className).toContain("focus-visible:outline-focus");
    expect(screen.getByRole("listbox", { name: "Suggestions" })).toBeTruthy();
    rerender(
      <Command label="명령" labels={{ list: "검색 결과" }}>
        <CommandInput />
        <CommandList>
          <CommandItem>주문</CommandItem>
        </CommandList>
      </Command>,
    );
    expect(screen.getByRole("listbox", { name: "검색 결과" })).toBeTruthy();
  });


  it("useCommandShortcut opens the palette with Ctrl+K and leaves Ctrl+K to cmdk while it is open", async () => {
    const user = userEvent.setup();
    function App() {
      const [open, setOpen] = React.useState(false);
      useCommandShortcut(() => setOpen(true));
      return (
        <CommandDialog open={open} onOpenChange={setOpen} label="Palette">
          <CommandInput />
          <CommandList>
            <CommandItem>Orders</CommandItem>
            <CommandItem>Shipping</CommandItem>
          </CommandList>
        </CommandDialog>
      );
    }
    render(<App />);
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.keyboard("{Control>}k{/Control}");
    await screen.findByRole("dialog", { name: "Palette" });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("combobox")));
    await user.keyboard("{ArrowDown}{Control>}k{/Control}");
    expect(selected()).toBe("Orders"); // cmdk moved up; the palette stayed open
    expect(screen.getByRole("dialog", { name: "Palette" })).toBeTruthy();
  });
});

describe("Command IME", () => {
  it("does not run the selected item or the passed onKeyDown on the Enter that commits a composition", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <Command label="Commands" onKeyDown={onKeyDown}>
        <CommandInput placeholder="Search" />
        <CommandList>
          <CommandItem onSelect={onSelect}>Orders</CommandItem>
        </CommandList>
      </Command>,
    );
    await user.tab();
    const input = screen.getByRole("combobox");
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(onSelect).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("Orders");
  });
});

it("searches when a Korean syllable is finished, not at each letter of it", () => {
  const onValueChange = vi.fn();
  render(
    <Command label="Commands">
      <CommandInput onValueChange={onValueChange} />
      <CommandList>
        <CommandEmpty>No results</CommandEmpty>
        <CommandItem>김하늘</CommandItem>
        <CommandItem>이도윤</CommandItem>
      </CommandList>
    </Command>,
  );
  const input = screen.getByRole("combobox") as HTMLInputElement;
  const shown = () => screen.getAllByRole("option").map((o) => o.textContent);
  fireEvent.compositionStart(input);
  for (const value of ["ㄱ", "기", "김"]) {
    fireEvent.input(input, { target: { value }, isComposing: true });
    expect(input.value).toBe(value);
    expect(shown()).toEqual(["김하늘", "이도윤"]);
  }
  expect(onValueChange).not.toHaveBeenCalled();
  fireEvent.compositionEnd(input);
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("김");
  expect(input.value).toBe("김");
  expect(shown()).toEqual(["김하늘"]);
  fireEvent.input(input, { target: { value: "" } });
  expect(shown()).toEqual(["김하늘", "이도윤"]);
});

it("useCommandShortcut reads the key's place when a Korean layout types a letter that is not Latin", () => {
  const onOpen = vi.fn();
  function App() {
    useCommandShortcut(onOpen);
    return null;
  }
  render(<App />);
  fireEvent.keyDown(document.body, { key: "ㅏ", code: "KeyK", ctrlKey: true });
  expect(onOpen).toHaveBeenCalledTimes(1);
  // Dvorak types "t" there: Ctrl+T is not this shortcut.
  fireEvent.keyDown(document.body, { key: "t", code: "KeyK", ctrlKey: true });
  fireEvent.keyDown(document.body, { key: "ㅏ", code: "KeyK" });
  expect(onOpen).toHaveBeenCalledTimes(1);
});
