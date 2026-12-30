import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/ui/field";
import { Form } from "@/components/ui/form";

it("blocks invalid submission then submits corrected data once", async () => {
  const user = userEvent.setup();
  const submit = vi.fn();
  render(<Form onSubmit={e => { e.preventDefault(); submit(); }}>
    <Field name="name"><FieldLabel>Name</FieldLabel><FieldControl required /><FieldError match="valueMissing">Required</FieldError></Field>
    <button>Save</button>
  </Form>);
  const save = screen.getByRole("button");
  await user.click(save);
  await screen.findByText("Required");
  expect(submit).not.toHaveBeenCalled();
  await user.type(screen.getByRole("textbox"), "Lee");
  await user.click(save);
  expect(screen.queryByText("Required")).toBeNull();
  expect(submit).toHaveBeenCalledTimes(1);
});

it("blocks repeated submission only while the owner is pending", async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  const form = (pending: boolean) => <Form pending={pending} onSubmit={e => { e.preventDefault(); save(); }}><button>Save</button></Form>;
  const view = render(form(true));
  await user.click(screen.getByRole("button"));
  expect(save).not.toHaveBeenCalled();
  view.rerender(form(false));
  await user.click(screen.getByRole("button"));
  expect(save).toHaveBeenCalledTimes(1);
});
