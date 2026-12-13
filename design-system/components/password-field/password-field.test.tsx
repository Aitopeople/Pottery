import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordField, type PasswordRule } from "@/components/ui/password-field";

const rules: PasswordRule[] = [
  { id: "length", label: "At least 12 characters", test: (value) => value.length >= 12 },
  { id: "number", label: "At least one number", test: (value) => /\d/.test(value) },
];

type DemoProps = { initial?: string; fieldProps?: Partial<React.ComponentProps<typeof Field>>; children?: React.ReactNode } & Partial<React.ComponentProps<typeof PasswordField>>;

function Demo({ initial = "", fieldProps, children, ...props }: DemoProps) {
  const [value, setValue] = React.useState(initial);
  return (
    <>
      <Field {...fieldProps}>
        <FieldLabel>Password</FieldLabel>
        <PasswordField value={value} onChange={setValue} autoComplete="current-password" {...props} />
        {children}
      </Field>
      <input aria-label="Next field" />
    </>
  );
}

// A password input has no role, so it is found by its label.
const box = () => screen.getByLabelText("Password") as HTMLInputElement;
const reveal = () => screen.getByRole("button", { name: "Show password" });
const status = () => document.querySelector('[data-slot="password-field-status"]') as HTMLElement;

describe("PasswordField keyboard", () => {
  it("hides the password when reveal is revoked and keeps it hidden when allowed again", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Demo initial="demo" />);
    await user.click(reveal());
    expect(box().type).toBe("text");
    rerender(<Demo revealable={false} />);
    expect(box().type).toBe("password");
    expect(box().value).toBe("demo");
    rerender(<Demo />);
    expect(box().type).toBe("password");
    expect(reveal().getAttribute("aria-pressed")).toBe("false");
  });

  it("reaches the reveal button with Tab after the input, and Enter and Space flip aria-pressed without moving focus", async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.tab();
    expect(document.activeElement).toBe(box());
    await user.keyboard("harbor-2026");
    expect(box().type).toBe("password");
    await user.tab();
    expect(document.activeElement).toBe(reveal());
    expect(reveal().getAttribute("aria-pressed")).toBe("false");
    await user.keyboard("{Enter}");
    expect(reveal().getAttribute("aria-pressed")).toBe("true");
    expect(box().type).toBe("text");
    expect(box().value).toBe("harbor-2026");
    // The name says what the button does and stays the same; aria-pressed says whether it is on.
    expect(document.activeElement).toBe(reveal());
    await user.keyboard(" ");
    expect(reveal().getAttribute("aria-pressed")).toBe("false");
    expect(box().type).toBe("password");
    expect(document.activeElement).toBe(reveal());
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText("Next field"));
  });

  it("keeps focus and the caret in the input when the button is pressed with the pointer", async () => {
    const user = userEvent.setup();
    render(<Demo initial="harbor-2026" />);
    await user.click(box());
    box().setSelectionRange(3, 3);
    await user.click(reveal());
    expect(reveal().getAttribute("aria-pressed")).toBe("true");
    expect(document.activeElement).toBe(box());
    expect(box().selectionStart).toBe(3);
    await user.keyboard("X");
    expect(box().value).toBe("harXbor-2026");
  });

  it("shows the Caps Lock notice in a status region while the input has focus, and drops it on blur", async () => {
    const user = userEvent.setup();
    render(<Demo labels={{ capsLock: "Caps Lock이 켜져 있어요" }} />);
    expect(status().getAttribute("role")).toBe("status");
    expect(status().textContent).toBe("");
    await user.tab();
    await user.keyboard("{CapsLock}a");
    expect(status().textContent).toBe("Caps Lock이 켜져 있어요");
    await user.keyboard("{CapsLock}b");
    expect(status().textContent).toBe("");
    await user.keyboard("{CapsLock}c");
    expect(status().textContent).toBe("Caps Lock이 켜져 있어요");
    await user.tab();
    expect(status().textContent).toBe("");
  });

  it("types and pastes the value as it is: nothing trimmed, nothing blocked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Controlled() {
      const [value, setValue] = React.useState("");
      return (
        <PasswordField
          aria-label="Password"
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
          autoComplete="new-password"
        />
      );
    }
    render(<Controlled />);
    await user.tab();
    await user.keyboard(" a ");
    expect(onChange).toHaveBeenLastCalledWith(" a ");
    await user.paste("  pasted pass phrase  ");
    expect(onChange).toHaveBeenLastCalledWith(" a   pasted pass phrase  ");
    expect(box().value).toBe(" a   pasted pass phrase  ");
  });
});

describe("PasswordField rules", () => {
  it("lists the rules before anything is typed, tied to the input, and says in words which are met", async () => {
    const user = userEvent.setup();
    render(<Demo rules={rules} autoComplete="new-password" labels={{ met: "충족", unmet: "아직" }} />);
    const list = document.querySelector('[data-slot="password-field-rules"]') as HTMLElement;
    expect(box().getAttribute("aria-describedby")?.split(" ")).toContain(list.id);
    const items = () => [...list.querySelectorAll("li")].map((li) => [...li.querySelectorAll("span:not([aria-hidden])")].map((span) => span.textContent));
    expect(items()).toEqual([
      ["At least 12 characters", "아직"],
      ["At least one number", "아직"],
    ]);
    await user.click(box());
    await user.keyboard("harbor7");
    expect(items()).toEqual([
      ["At least 12 characters", "아직"],
      ["At least one number", "충족"],
    ]);
    await user.keyboard("-lights");
    expect(items().map((item) => item[1])).toEqual(["충족", "충족"]);
    expect(list.querySelectorAll("li[data-met]")).toHaveLength(2);
  });

  it("never marks the field invalid from the rules, and never stops typing", async () => {
    const user = userEvent.setup();
    render(<Demo rules={rules} autoComplete="new-password" />);
    await user.click(box());
    await user.keyboard("a");
    await user.tab();
    expect(box().value).toBe("a");
    expect(box().getAttribute("aria-invalid")).toBeNull();
  });

  it("has no list without rules", () => {
    render(<Demo />);
    expect(document.querySelector('[data-slot="password-field-rules"]')).toBeNull();
    expect(box().getAttribute("aria-describedby")).toBeNull();
  });
});

describe("PasswordField in a Field", () => {
  it("passes id, name, required, autoComplete, aria-invalid and aria-describedby to the input", () => {
    render(
      <>
        <p id="hint">Use the password for this workspace.</p>
        <label htmlFor="pw">Password</label>
        <PasswordField id="pw" name="password" required aria-invalid aria-describedby="hint" value="" onChange={() => undefined} autoComplete="current-password" rules={rules} />
      </>,
    );
    const input = box();
    expect(input.id).toBe("pw");
    expect(input.name).toBe("password");
    expect(input.required).toBe(true);
    expect(input.autocomplete).toBe("current-password");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const described = input.getAttribute("aria-describedby")!.split(" ");
    expect(described[0]).toBe("hint");
    expect(described).toContain(document.querySelector('[data-slot="password-field-rules"]')!.id);
    expect(input.getAttribute("spellcheck")).toBe("false");
  });

  it("is labelled, described and marked invalid by its Field, as Input is", () => {
    render(
      <Demo fieldProps={{ invalid: true }} rules={rules}>
        <FieldDescription>Use the password for this workspace.</FieldDescription>
        <FieldError match>Enter your password.</FieldError>
      </Demo>,
    );
    const input = box();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const described = input.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toContain("Use the password for this workspace.");
    expect(described).toContain("Enter your password.");
    expect(described.some((text) => text?.includes("At least 12 characters"))).toBe(true);
  });

  it("turns the input and the button off when disabled, by its own prop or its Field's", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Demo disabled />);
    expect(box().disabled).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText("Next field"));
    unmount();
    render(<Demo fieldProps={{ disabled: true }} />);
    expect(box().disabled).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText("Next field"));
  });

  it("has no button with revealable={false}", () => {
    render(<Demo revealable={false} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("hides the characters again when its form submits", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Demo initial="harbor-2026" />
      </form>,
    );
    await user.click(reveal());
    expect(box().type).toBe("text");
    fireEvent.submit(box().form!);
    expect(onSubmit).toHaveBeenCalled();
    expect(box().type).toBe("password");
    expect(reveal().getAttribute("aria-pressed")).toBe("false");
  });
});
