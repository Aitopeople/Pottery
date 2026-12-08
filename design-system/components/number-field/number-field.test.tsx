import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { NumberField } from "@/components/ui/number-field";

describe("NumberField keyboard", () => {
  it("tabs straight to the input and steps with the arrow keys, Home and End", async () => {
    const user = userEvent.setup();
    render(
      <>
        <NumberField defaultValue={5} min={0} max={99} aria-label="Quantity" />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    const input = screen.getByRole("textbox", { name: "Quantity" }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    await user.keyboard("{ArrowUp}");
    expect(input.value).toBe("6");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(input.value).toBe("4");
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(input.value).toBe("14");
    await user.keyboard("{End}");
    expect(input.value).toBe("99");
    await user.keyboard("{Home}");
    expect(input.value).toBe("0");
    // The stepper buttons stay out of the Tab order.
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
  });

  it("takes typed digits", async () => {
    const user = userEvent.setup();
    render(<NumberField defaultValue={1} aria-label="Quantity" />);
    await user.tab();
    const input = screen.getByRole("textbox", { name: "Quantity" }) as HTMLInputElement;
    await user.keyboard("{Backspace}12");
    expect(input.value).toBe("12");
  });
});
