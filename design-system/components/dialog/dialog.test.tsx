import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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

  it("scrolls a focused control and its outline clear of sticky actions", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Import</DialogTitle>
          <button>Template</button>
          <button style={{ outlineWidth: "2px", outlineOffset: "2px" }}>Choose file</button>
          <DialogFooter style={{ position: "sticky" }}><button>Import</button></DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const first = await screen.findByRole("button", { name: "Template" });
    await waitFor(() => expect(document.activeElement).toBe(first));
    const zone = screen.getByRole("button", { name: "Choose file" });
    const scroll = zone.closest<HTMLElement>("[data-slot=dialog-scroll]")!;
    const footer = screen.getByRole("button", { name: "Import" }).parentElement!;
    Object.defineProperties(scroll, { clientHeight: { value: 600 }, scrollHeight: { value: 1100 } });
    vi.spyOn(scroll, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 600));
    vi.spyOn(footer, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 400, 300, 200));
    // Only the lower edge of the outline overlaps the action bar.
    vi.spyOn(zone, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 198, 300, 200));
    await user.tab();
    await waitFor(() => expect(scroll.scrollTop).toBe(98));
    expect(document.activeElement).toBe(zone);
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

it("limits custom actions to the available footer width", () => {
  const {container} = render(<DialogFooter><button>내 일정에서 빼기</button></DialogFooter>);
  expect(container.firstElementChild?.className).toContain("max-w-full");
});
