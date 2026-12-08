import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Tooltip } from "@/components/ui/tooltip";

describe("Tooltip keyboard", () => {
  it("shows on keyboard focus, hides with Escape, and leaves the trigger working", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Tooltip content="Print labels">
        <button type="button" aria-label="Print labels" onClick={onClick}>
          P
        </button>
      </Tooltip>,
    );
    const popup = () => document.querySelector("[data-slot=tooltip]");
    expect(popup()).toBeNull();
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Print labels" });
    expect(document.activeElement).toBe(trigger);
    await waitFor(() => expect(popup()?.textContent).toBe("Print labels"));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(popup()).toBeNull());
    expect(document.activeElement).toBe(trigger);

    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
