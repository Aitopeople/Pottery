import { Slider } from "@/components/ui/slider";

export default {
  title: "Forms/Slider",
  component: Slider,
  args: { defaultValue: 40, "aria-label": "할인율", className: "max-w-[20rem]" },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };
