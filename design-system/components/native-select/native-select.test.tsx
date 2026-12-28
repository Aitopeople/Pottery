import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";

const options = [
  <option key="cj" value="cj">
    CJ
  </option>,
  <option key="hj" value="hj">
    Hanjin
  </option>,
];

describe("NativeSelect keyboard", () => {
  it("submits the displayed option value after selection", async () => {
    const user = userEvent.setup();
    render(<form><NativeSelect name="ship">{options}</NativeSelect></form>);
    const select = screen.getByRole<HTMLSelectElement>("combobox");
    await user.selectOptions(select, "hj");
    await user.tab();
    expect(document.activeElement).not.toBe(select);
    expect(select.selectedOptions[0].textContent).toBe("Hanjin");
    expect(new FormData(select.form!).get("ship")).toBe("hj");
  });

  it("takes focus with Tab on the native select", async () => {
    const user = userEvent.setup();
    render(<NativeSelect aria-label="Carrier">{options}</NativeSelect>);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Carrier" }));
  });

  it("is skipped by Tab when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <NativeSelect aria-label="Off" disabled>
          {options}
        </NativeSelect>
        <NativeSelect aria-label="On">{options}</NativeSelect>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "On" }));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(document.body);
  });
});

it("takes the label, help text, error and disabled state of the Field around it", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const view = (disabled: boolean, id?: string) => (
    <Field name="carrier" invalid={!disabled} disabled={disabled}>
      <FieldLabel>Carrier</FieldLabel>
      <NativeSelect id={id} defaultValue="hj" onChange={(event) => onChange(event.target.value)}>{options}</NativeSelect>
      <FieldDescription>Who collects it</FieldDescription>
      <FieldError match>Choose a carrier</FieldError>
    </Field>
  );
  const { rerender } = render(view(false));
  const select = screen.getByRole("combobox", { name: "Carrier" }) as HTMLSelectElement;
  expect([select.tagName, select.value, select.name]).toEqual(["SELECT", "hj", "carrier"]);
  const help = select.getAttribute("aria-describedby")!.split(" ").map((x) => document.getElementById(x)?.textContent);
  expect(help).toEqual(["Who collects it", "Choose a carrier"]);
  expect(select.getAttribute("aria-invalid")).toBe("true");
  await user.selectOptions(select, "cj");
  expect(onChange).toHaveBeenCalledExactlyOnceWith("cj");
  expect(select.value).toBe("cj");
  rerender(view(false, "carrier-id"));
  expect(screen.getByRole("combobox", { name: "Carrier" }).id).toBe("carrier-id");
  rerender(view(true));
  expect(select.disabled).toBe(true);
});
