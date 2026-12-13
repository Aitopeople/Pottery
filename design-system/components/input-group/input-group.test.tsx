import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Field } from "@/components/ui/field";

describe("InputGroup keyboard", () => {
  it("tabs past the addons to the input and accepts typing", async () => {
    const user = userEvent.setup();
    render(
      <InputGroup>
        <InputGroupAddon>KRW</InputGroupAddon>
        <InputGroupInput aria-label="Price" />
        <InputGroupAddon>VAT incl.</InputGroupAddon>
      </InputGroup>,
    );
    await user.tab();
    const input = screen.getByRole("textbox", { name: "Price" }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    await user.keyboard("12000");
    expect(input.value).toBe("12000");
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });

  it("reaches a button placed in an addon after the input", async () => {
    const user = userEvent.setup();
    render(
      <InputGroup>
        <InputGroupInput aria-label="Link" defaultValue="https://example.com" />
        <InputGroupAddon>
          <button type="button">Copy</button>
        </InputGroupAddon>
      </InputGroup>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Link" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));
  });
});

describe("InputGroup states", () => {
  it("styles the frame from the input's disabled and invalid state", () => {
    const { rerender, container } = render(
      <InputGroup>
        <InputGroupInput aria-label="Weight" disabled />
        <InputGroupAddon>kg</InputGroupAddon>
      </InputGroup>,
    );
    const frame = () => container.querySelector('[data-slot="input-group"]') as HTMLElement;
    expect(screen.getByRole("textbox").hasAttribute("data-disabled")).toBe(true);
    expect(frame().className).toContain("has-data-disabled:bg-surface-muted");
    const unit = screen.getByText("kg");
    expect(unit.className).toContain("text-fg-subtle");
    expect(unit.className).not.toContain("text-fg-disabled");
    rerender(
      <Field invalid>
        <InputGroup>
          <InputGroupInput aria-label="Weight" />
          <InputGroupAddon>kg</InputGroupAddon>
        </InputGroup>
      </Field>,
    );
    expect(screen.getByRole("textbox").hasAttribute("data-invalid")).toBe(true);
    expect(frame().className).toContain("has-data-invalid:border-danger-fg");
  });
});
