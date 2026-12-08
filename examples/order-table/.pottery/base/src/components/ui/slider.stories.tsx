import { Slider } from "@/components/ui/slider";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Slider",
  component: Slider,
  args: { defaultValue: 40, "aria-label": sample({ en: "Discount rate", ko: "할인율" }), className: "max-w-[20rem]" },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };
