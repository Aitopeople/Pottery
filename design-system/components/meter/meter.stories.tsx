import { Meter } from "@/components/ui/meter";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Meter",
  component: Meter,
  args: { value: 72, label: sample({ en: "Shipping limit this month", ko: "이번 달 발송 한도" }), className: "max-w-[24rem]" },
};

export const Default = {};
/** No visible label: `aria-label` names the bar. */
export const BarOnly = { args: { label: undefined, "aria-label": sample({ en: "Shipping limit this month", ko: "이번 달 발송 한도" }) } };
