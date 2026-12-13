import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { NumberField } from "@/components/ui/number-field";
import { Field } from "@/components/ui/field";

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

describe("NumberField states", () => {
  it("fits the controls by default and lets the input fill a wider frame", () => {
    const { rerender } = render(<NumberField aria-label="Copies" />);
    const group = screen.getByRole("group");
    expect(group.classList.contains("inline-flex")).toBe(true);
    expect(group.classList.contains("max-w-full")).toBe(true);
    rerender(<NumberField aria-label="Copies" className="w-full" />);
    expect(group.classList.contains("w-full")).toBe(true);
    expect(screen.getByRole("textbox").classList.contains("grow")).toBe(true);
    for (const button of screen.getAllByRole("button")) {
      expect(button.classList.contains("shrink-0")).toBe(true);
      expect(button.classList.contains("max-w-1/3")).toBe(true);
    }
  });

  it("styles the whole group when disabled or invalid, not only the steppers", () => {
    const { rerender, container } = render(<NumberField aria-label="Quantity" defaultValue={1} disabled />);
    const group = () => container.querySelector('[role="group"]') as HTMLElement;
    expect(group().hasAttribute("data-disabled")).toBe(true);
    expect(group().className).toContain("data-disabled:bg-surface-muted");
    expect(screen.getByRole("textbox").className).toContain("data-disabled:text-fg-disabled");
    rerender(
      <Field invalid>
        <NumberField aria-label="Quantity" defaultValue={1} />
      </Field>,
    );
    expect(group().hasAttribute("data-invalid")).toBe(true);
    expect(group().className).toContain("data-invalid:border-danger-fg");
  });


  it("draws the stepper signs as hidden inline SVG, so the buttons are named only by labels", () => {
    render(<NumberField aria-label="Quantity" defaultValue={1} />);
    for (const name of ["Decrease", "Increase"]) {
      const button = screen.getByRole("button", { name });
      expect(button.textContent).toBe("");
      expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    }
  });
});
