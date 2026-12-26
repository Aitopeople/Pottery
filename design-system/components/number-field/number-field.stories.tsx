import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import * as React from "react";
import { NumberField, type NumberFieldProps } from "@/components/ui/number-field";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Number Field",
  component: NumberField,
  argTypes: {
    defaultValue: { control: { type: "number", min: 0, max: 99 } },
    min: { control: { type: "number", min: -100, max: 0 } },
    max: { control: { type: "number", min: 1, max: 10000 } },
    step: { control: { type: "number", min: 1, max: 100 } },
  },
  args: {
    disabled: false,
    step: 1,
    defaultValue: 1,
    min: 0,
    max: 99,
    "aria-label": sample({ en: "Copies", ko: "인쇄 매수" }),
    labels: sample({ en: undefined, ko: { decrement: "줄이기", increment: "늘리기" } }),
  },
};

export const Default = {
  keyboardFlow: () => {
    const field = { role: "textbox", name: sample({ en: "Copies", ko: "인쇄 매수" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...field, value: "1" } },
      { press: "ArrowUp" }, { expectFocus: { ...field, value: "2" } },
      { press: "ArrowDown" }, { expectFocus: { ...field, value: "1" } },
    ];
  },
  args: { format: "decimal" },
  argTypes: { format: { options: ["decimal", "percent", "unit"] } },
  render: ({ format, ...args }: Omit<NumberFieldProps, "format"> & { format: "decimal" | "percent" | "unit" }) => (
    <NumberField {...args} format={format === "unit" ? { style: "unit", unit: "kilogram" } : { style: format }} />
  ),
};
export const Disabled = { args: { disabled: true } };

/** Focuses the input on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>("input")?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: (args: NumberFieldProps) => (
    <FocusFirst>
      <NumberField {...args} />
    </FocusFirst>
  ),
};

/** Inside an invalid Field the group gets the danger border. */
export const Invalid = {
  argTypes: { defaultValue: { control: false }, "aria-label": { control: false } },
  render: (args: NumberFieldProps) => (
    <Field invalid>
      <FieldLabel>{sample({ en: "Copies", ko: "인쇄 매수" })}</FieldLabel>
      <NumberField {...args} aria-label={undefined} defaultValue={0} />
      <FieldError match>{sample({ en: "Enter at least 1 copy", ko: "1장 이상 입력해 주세요" })}</FieldError>
    </Field>
  ),
};
