import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

function Example({ onConfirm = () => {} }: { onConfirm?: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger>Cancel order</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
        <AlertDialogDescription>The payment is refunded. This cannot be undone.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose>Go back</AlertDialogClose>
          <AlertDialogClose onClick={onConfirm}>Confirm</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

describe("AlertDialog keyboard", () => {
  it("opens with Enter, focuses the first button, keeps Tab inside and closes with Escape back to the trigger", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Example onConfirm={onConfirm} />);
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Cancel order" });
    expect(document.activeElement).toBe(trigger);

    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("alertdialog", { name: "Cancel this order?" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    const back = screen.getByRole("button", { name: "Go back" });
    const scroll = dialog.querySelector("[data-slot=alert-dialog-scroll]");
    expect(scroll?.contains(screen.getByRole("heading", { name: "Cancel this order?" }))).toBe(true);
    expect(scroll?.contains(back)).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(back));

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Confirm" }));
    await user.tab();
    // Past the last element, a focus guard sends focus back to the first one.
    await waitFor(() => expect(document.activeElement).toBe(back));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("runs the confirm action with Space and closes", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Example onConfirm={onConfirm} />);
    await user.tab();
    await user.keyboard(" ");
    await screen.findByRole("alertdialog");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Go back" })));
    await user.tab();
    await user.keyboard(" ");
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});
