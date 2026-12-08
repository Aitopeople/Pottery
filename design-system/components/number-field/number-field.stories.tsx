import * as React from "react";
import { NumberField, type NumberFieldProps } from "@/components/ui/number-field";

export default {
  title: "Forms/Number Field",
  component: NumberField,
  args: { defaultValue: 1, min: 0, max: 99, "aria-label": "수량" },
};

export const Default = {};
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
