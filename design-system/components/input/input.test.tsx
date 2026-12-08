import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Input } from "@/components/ui/input";

describe("Input keyboard", () => {
  it("takes focus with Tab and accepts typing", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Input aria-label="Order number" onValueChange={onValueChange} />);
    await user.tab();
    const input = screen.getByRole("textbox", { name: "Order number" }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    await user.keyboard("ORD-12");
    expect(input.value).toBe("ORD-12");
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBe("ORD-12");
  });

  it("skips a disabled input", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Input aria-label="Off" disabled />
        <Input aria-label="On" />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "On" }));
  });
});
