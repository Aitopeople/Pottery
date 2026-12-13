import { Meter } from "@/components/ui/meter";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Meter",
  component: Meter,
  args: { value: 72, label: sample({ en: "Storage used", ko: "사용한 저장 공간" }), className: "max-w-[24rem]" },
};

export const Default = {};
/** No visible label: `aria-label` names the bar. */
export const BarOnly = { args: { label: undefined, "aria-label": sample({ en: "Storage used", ko: "사용한 저장 공간" }) } };
