import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Input } from "@/components/ui/input";

describe("Input keyboard", () => {
  it("changes only the editable value", async () => {
    const user = userEvent.setup();
    render(<><Input /><Input readOnly defaultValue="Fixed" /><Input disabled defaultValue="Off" /></>);
    const fields = screen.getAllByRole<HTMLInputElement>("textbox");
    for (const input of fields) await user.type(input, "X");
    expect(fields.map(input => input.value)).toEqual(["X", "Fixed", "Off"]);
  });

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

describe("Input IME", () => {
  it("does not pass on the Enter that commits a composition, by isComposing or Safari's keyCode 229", async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn();
    render(<Input aria-label="Search orders" onKeyDown={onKeyDown} />);
    const input = screen.getByRole("textbox", { name: "Search orders" });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(onKeyDown).not.toHaveBeenCalled();
    await user.click(input);
    await user.keyboard("{Enter}");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onKeyDown.mock.calls[0][0].key).toBe("Enter");
  });
});
