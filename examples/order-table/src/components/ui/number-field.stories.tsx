import { NumberField } from "@/components/ui/number-field";

export default {
  title: "Forms/Number Field",
  component: NumberField,
  args: { defaultValue: 1, min: 0, max: 99, "aria-label": "수량" },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };
