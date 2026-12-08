import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Field } from "@/components/ui/field";

function Shipping({ onValueChange }: { onValueChange?: (value: unknown) => void }) {
  return (
    <RadioGroup defaultValue="dawn" aria-label="Shipping" onValueChange={onValueChange}>
      <RadioGroupItem value="standard">Standard</RadioGroupItem>
      <RadioGroupItem value="dawn">Dawn</RadioGroupItem>
      <RadioGroupItem value="quick" disabled>
        Quick
      </RadioGroupItem>
      <RadioGroupItem value="pickup">Pickup</RadioGroupItem>
    </RadioGroup>
  );
}

describe("RadioGroup keyboard", () => {
  it("tabs to the checked radio and selects with the arrow keys, skipping disabled ones", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Shipping onValueChange={onValueChange} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Dawn" }));
    await user.keyboard("{ArrowDown}");
    const pickup = screen.getByRole("radio", { name: "Pickup" });
    expect(document.activeElement).toBe(pickup);
    expect(pickup.getAttribute("aria-checked")).toBe("true");
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBe("pickup");
    await user.keyboard("{ArrowUp}");
    const dawn = screen.getByRole("radio", { name: "Dawn" });
    expect(document.activeElement).toBe(dawn);
    expect(dawn.getAttribute("aria-checked")).toBe("true");
  });

  it("wraps from the last radio to the first", async () => {
    const user = userEvent.setup();
    render(<Shipping />);
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    const standard = screen.getByRole("radio", { name: "Standard" });
    expect(document.activeElement).toBe(standard);
    expect(standard.getAttribute("aria-checked")).toBe("true");
  });

  it("checks with Space but not Enter", async () => {
    const user = userEvent.setup();
    render(
      <RadioGroup aria-label="Size">
        <RadioGroupItem value="s">Small</RadioGroupItem>
        <RadioGroupItem value="l">Large</RadioGroupItem>
      </RadioGroup>,
    );
    await user.tab();
    const small = screen.getByRole("radio", { name: "Small" });
    expect(document.activeElement).toBe(small);
    await user.keyboard("{Enter}");
    expect(small.getAttribute("aria-checked")).toBe("false");
    await user.keyboard(" ");
    expect(small.getAttribute("aria-checked")).toBe("true");
  });

  it("leaves the group with a single Tab", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Shipping />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
  });
});

describe("RadioGroup states", () => {
  it("shows a danger border on each radio inside an invalid Field", () => {
    render(
      <Field invalid>
        <RadioGroup aria-label="Delivery">
          <RadioGroupItem value="a">Standard</RadioGroupItem>
          <RadioGroupItem value="b">Pickup</RadioGroupItem>
        </RadioGroup>
      </Field>,
    );
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio.hasAttribute("data-invalid")).toBe(true);
      expect(radio.className).toContain("data-invalid:border-danger-fg");
    }
  });
});
