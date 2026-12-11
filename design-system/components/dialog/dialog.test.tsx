import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

function Example() {
  return (
    <Dialog>
      <DialogTrigger>Add tracking number</DialogTrigger>
      <DialogContent>
        <DialogTitle>Tracking number</DialogTitle>
        <DialogDescription>Links a tracking number to the order.</DialogDescription>
        <input aria-label="Number" />
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <DialogClose>Save</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog keyboard", () => {
  it("opens with Enter and moves focus to the first field", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add tracking number" }));
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "Tracking number" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    const scroll = dialog.querySelector("[data-slot=dialog-scroll]");
    expect(scroll?.contains(screen.getByRole("heading", { name: "Tracking number" }))).toBe(true);
    expect(scroll?.contains(screen.getByRole("button", { name: "Save" }))).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Number" })));
  });

  it("keeps Tab inside the dialog and returns focus to the trigger on Escape", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    const trigger = document.activeElement;
    await user.keyboard(" ");
    await screen.findByRole("dialog");
    const field = screen.getByRole("textbox", { name: "Number" });
    await waitFor(() => expect(document.activeElement).toBe(field));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save" }));
    await user.tab();
    // Past the last element, a focus guard sends focus back to the first one.
    await waitFor(() => expect(document.activeElement).toBe(field));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });


  it("drops its padding with flush instead of fighting it with p-0", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent flush aria-label="Warehouses">
          <DialogTitle>Warehouses</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Warehouses" });
    expect(dialog.className).not.toContain("p-lg");
    expect(dialog.querySelector("[data-slot=dialog-scroll]")).toBeNull();
  });
});
