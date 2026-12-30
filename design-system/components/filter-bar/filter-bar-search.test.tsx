import userEvent from "@testing-library/user-event";
import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { SearchField } from "@/components/ui/filter-bar-search";

it("restores focus when an empty search collapses", async () => {
  render(<SearchField label="Find" value="" trigger="Open" onValueChange={()=>{}} />);
  const button = screen.getByRole("button");
  fireEvent.click(button);
  const input = screen.getByRole("searchbox");
  expect(document.activeElement).toBe(input);
  fireEvent.keyDown(input, {key:"Escape"});
  expect(document.activeElement).toBe(button);
});

it("retains focus after clearing a prefilled query and respects read-only values", async () => {
  const change = vi.fn();
  const search = (value: string, readOnly = false) =>
    <SearchField label="Find" value={value} trigger="Open" clearLabel="Clear" readOnly={readOnly} onValueChange={change} />;
  const { rerender } = render(search("x", true));
  const user = userEvent.setup();
  const input = screen.getByRole("searchbox");
  await user.click(input);
  await user.keyboard("{Escape}");
  expect(change).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  rerender(search("x"));
  await user.keyboard("{Backspace}");
  expect(change).toHaveBeenCalledWith("");
  rerender(search(""));
  expect(document.activeElement).toBe(input);
});
