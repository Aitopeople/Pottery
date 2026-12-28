import { Field, FieldError } from "@/components/ui/field";
import * as React from "react";
import { Checkbox, type CheckboxProps } from "@/components/ui/checkbox";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Checkbox",
  component: Checkbox,
  argTypes: { size: { options: ["sm", "md", "lg"] } },
  args: { size: "md", defaultChecked: false, disabled: false, indeterminate: false, "aria-label": sample({ en: "Select", ko: "선택" }) },
};

export const Unchecked = {
  keyboardFlow: () => {
    const box = { role: "checkbox", name: sample({ en: "Select", ko: "선택" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...box, checked: false } },
      { press: "Space" }, { expectFocus: { ...box, checked: true } },
      { press: "Space" }, { expectFocus: { ...box, checked: false } },
    ];
  },
};
export const Checked = { args: { defaultChecked: true } };
export const Indeterminate = { args: { indeterminate: true } };
export const Disabled = { args: { disabled: true, defaultChecked: true } };
export const WithLabel = {
  render: () => (
    <label className="flex items-center gap-xs text-body-sm text-fg">
      <Checkbox /> {sample({ en: "I agree to the terms", ko: "약관에 동의합니다" })}
    </label>
  ),
};

/** Focuses the checkbox on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>('[role="checkbox"]')?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: (args: CheckboxProps) => (
    <FocusFirst>
      <Checkbox {...args} />
    </FocusFirst>
  ),
};

/** Inside an invalid Field the box gets the danger border. */
export const Invalid = {
  render: () => (
    <Field invalid>
      <label className="flex items-center gap-xs text-body-sm text-fg">
        <Checkbox /> {sample({ en: "I agree to the terms", ko: "약관에 동의합니다" })}
      </label>
      <FieldError match>{sample({ en: "Agree to the terms to continue", ko: "계속하려면 약관에 동의한다" })}</FieldError>
    </Field>
  ),
};

export const CustomMark = {
  render: () => (
    <label className="inline-flex items-center gap-sm">
      <Checkbox defaultChecked unstyled renderIndicator={({ indeterminate }) => indeterminate ? "−" : "●"}
        className="grid size-control-md shrink-0 place-items-center rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-2" />
      {sample({ en: "Include footnotes", ko: "각주 포함" })}
    </label>
  ),
};
