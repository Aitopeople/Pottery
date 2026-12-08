import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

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
