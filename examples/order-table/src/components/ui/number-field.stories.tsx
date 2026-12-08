import { NumberField } from "@/components/ui/number-field";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Number Field",
  component: NumberField,
  args: {
    defaultValue: 1,
    min: 0,
    max: 99,
    "aria-label": sample({ en: "Quantity", ko: "수량" }),
    labels: sample({ en: undefined, ko: { decrement: "줄이기", increment: "늘리기" } }),
  },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };
