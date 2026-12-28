import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { Field, FieldControl, FieldLabel } from "@/components/ui/field";
import { Fieldset, FieldsetLegend } from "@/components/ui/fieldset";

it("names the group and prevents editing a disabled child", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<Fieldset disabled>
    <FieldsetLegend>Delivery</FieldsetLegend>
    <Field><FieldLabel>City</FieldLabel><FieldControl defaultValue="Seoul" /></Field>
  </Fieldset>);
  const city = screen.getByRole<HTMLInputElement>("textbox", { name: "City" });
  expect(screen.getByRole("group", { name: "Delivery" }).contains(city)).toBe(true);
  await user.type(city, "X");
  expect(city.value).toBe("Seoul");
  rerender(<Fieldset>
    <FieldsetLegend>Delivery</FieldsetLegend>
    <Field><FieldLabel>City</FieldLabel><FieldControl defaultValue="Seoul" /></Field>
  </Fieldset>);
  await user.type(city, "X");
  expect(city.value).toBe("SeoulX");
});
