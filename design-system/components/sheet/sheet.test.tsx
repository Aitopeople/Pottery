import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

describe("Sheet keyboard", () => {
  it("opens with Enter, keeps Tab inside, and closes with Escape back to the trigger", async () => {
    const user = userEvent.setup();
    render(
      <Sheet>
        <SheetTrigger>Order details</SheetTrigger>
        <SheetContent side="left">
          <SheetTitle>ORD-1207-0004</SheetTitle>
          <SheetDescription>Delayed</SheetDescription>
          <a href="#tracking">Tracking</a>
          <SheetFooter>
            <SheetClose>Close</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>,
    );
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Order details" });
    expect(document.activeElement).toBe(trigger);
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog", { name: "ORD-1207-0004" });
    const link = screen.getByRole("link", { name: "Tracking" });
    await waitFor(() => expect(document.activeElement).toBe(link));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }));
    await user.tab();
    // Past the last element, a focus guard sends focus back to the first one.
    await waitFor(() => expect(document.activeElement).toBe(link));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });
});
