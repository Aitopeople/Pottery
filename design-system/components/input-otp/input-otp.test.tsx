import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InputOTP } from "@/components/ui/input-otp";
import { Field } from "@/components/ui/field";

function Code(props: { onValueComplete?: (value: string) => void; onValueChange?: (value: string) => void }) {
  return (
    <>
      <label htmlFor="code">Code</label>
      <InputOTP id="code" length={4} {...props} />
    </>
  );
}

const slots = () => screen.getAllByRole("textbox") as HTMLInputElement[];
const typed = () => slots().map((s) => s.value).join("");

describe("InputOTP keyboard", () => {
  it("tabs to the first slot and moves forward as digits are typed", async () => {
    const user = userEvent.setup();
    const onValueComplete = vi.fn();
    render(<Code onValueComplete={onValueComplete} />);
    await user.tab();
    expect(slots()).toHaveLength(4);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Code" }));
    await user.keyboard("12");
    expect(document.activeElement).toBe(slots()[2]);
    await user.keyboard("34");
    expect(typed()).toBe("1234");
    expect(onValueComplete.mock.calls.at(-1)?.[0]).toBe("1234");
  });

  it("moves between slots with the arrow keys, Home and End, and goes back on Backspace", async () => {
    const user = userEvent.setup();
    render(<Code />);
    await user.tab();
    await user.keyboard("123");
    expect(document.activeElement).toBe(slots()[3]);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(slots()[2]);
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(slots()[0]);
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(slots()[3]);
    await user.keyboard("{Backspace}");
    expect(document.activeElement).toBe(slots()[2]);
    expect(typed()).toBe("12");
  });

  it("fills the slots from the focused one on paste", async () => {
    const user = userEvent.setup();
    const complete = vi.fn(), change = vi.fn();
    render(<Code onValueComplete={complete} onValueChange={change} />);
    await user.tab();
    await user.paste("4829");
    expect(typed()).toBe("4829");
    expect(complete.mock.calls.at(-1)?.[0]).toBe("4829");
    await user.click(slots()[3]);
    await user.keyboard("5");
    expect(typed()).toBe("4825");
    // Replacing a digit in a complete code changes the value without completing it again.
    expect(change.mock.calls.at(-1)?.[0]).toBe("4825");
  });

  it("is one Tab stop", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Code />
        <button type="button">Verify</button>
      </>,
    );
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Verify" }));
  });
});

describe("InputOTP states", () => {
  it("marks every slot disabled or invalid with a style for each", () => {
    const { rerender } = render(<InputOTP length={4} aria-label="Code" disabled />);
    const slots = () => screen.getAllByRole("textbox"); // the slots, not the hidden form input
    for (const slot of slots()) {
      expect(slot.hasAttribute("data-disabled")).toBe(true);
      expect(slot.className).toContain("data-disabled:text-fg-disabled");
    }
    rerender(
      <Field invalid>
        <InputOTP length={4} aria-label="Code" />
      </Field>,
    );
    for (const slot of slots()) {
      expect(slot.hasAttribute("data-invalid")).toBe(true);
      expect(slot.className).toContain("data-invalid:border-danger-fg");
    }
  });
});
