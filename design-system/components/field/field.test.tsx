import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { useFieldParts, Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { FormValue, useFormReset } from "@/components/ui/form-value";

it("reaches the control with the keyboard and reads its label, help and error", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<Field invalid><FieldLabel>Name</FieldLabel><FieldControl /><FieldDescription>As on the card</FieldDescription><FieldError match>Enter a name</FieldError></Field>);
  await user.tab();
  const input = screen.getByRole("textbox", { name: "Name" });
  expect(document.activeElement).toBe(input);
  await user.keyboard("Kim");
  expect((input as HTMLInputElement).value).toBe("Kim");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  const described = input.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)?.textContent);
  expect(described).toEqual(expect.arrayContaining(["As on the card", "Enter a name"]));
  rerender(<Field><FieldLabel>Name</FieldLabel><FieldControl /><FieldDescription>As on the card</FieldDescription></Field>);
  const valid = screen.getByRole("textbox", { name: "Name", description: "As on the card" });
  expect(valid.getAttribute("aria-invalid")).not.toBe("true");
});

function Picker({ onReset }: { onReset: () => void }) {
  const button = React.useRef<HTMLButtonElement>(null);
  useFormReset(button, onReset);
  return (
    <>
      <FormValue name="day" value="2026-12-23" onFocus={() => button.current?.focus()} />
      <button ref={button} type="button">Pick a day</button>
    </>
  );
}

it("submits the value of a control without a form element, outside the Tab order, and follows reset", async () => {
  const user = userEvent.setup();
  const onReset = vi.fn();
  render(<form aria-label="Order"><Picker onReset={onReset} /><button type="reset">Reset</button></form>);
  const form = screen.getByRole<HTMLFormElement>("form");
  expect(new FormData(form).get("day")).toBe("2026-12-23");
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Pick a day" }));
  // The browser focuses the hidden input when it reports a problem; the visible control takes it.
  form.querySelector<HTMLInputElement>('[name="day"]')!.focus();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Pick a day" }));
  await user.tab();
  await user.keyboard("{Enter}");
  expect(onReset).toHaveBeenCalledTimes(1);
});

it("links just the mounted parts to a custom focus target", () => {
  function Unit({ failed }: { failed: boolean }) {
    const parts = useFieldParts({ error: failed, description: true, describedBy: "unit" });
    return <><label {...parts.label}>Range</label><button {...parts.control}>Pick</button>
      <span id="unit">Days</span><span {...parts.description}>Choose dates</span>
      {failed && <span {...parts.error}>Missing end</span>}</>;
  }
  const { rerender } = render(<Unit failed />);
  const button = screen.getByRole("button", { name: "Range" });
  const descriptions = () => button.getAttribute("aria-describedby")!.split(" ").map(id => document.getElementById(id)?.textContent);
  expect(descriptions()).toEqual(["Days", "Choose dates", "Missing end"]);
  rerender(<Unit failed={false} />);
  expect(descriptions()).toEqual(["Days", "Choose dates"]);
  expect(button.hasAttribute("aria-invalid")).toBe(false);
});
