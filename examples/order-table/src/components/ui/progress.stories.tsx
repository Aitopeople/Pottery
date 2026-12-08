import { Progress } from "@/components/ui/progress";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Progress",
  component: Progress,
  args: { value: 64, label: sample({ en: "Printing shipping labels", ko: "송장 일괄 출력" }), className: "max-w-[24rem]" },
};

export const Default = {};
export const Indeterminate = { args: { value: null, label: sample({ en: "Preparing", ko: "준비 중" }) } };
export const Complete = { args: { value: 100 } };
/** No visible label: `aria-label` names the bar. */
export const BarOnly = { args: { label: undefined, "aria-label": sample({ en: "Printing shipping labels", ko: "송장 일괄 출력" }) } };
