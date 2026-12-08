import { Progress } from "@/components/ui/progress";

export default {
  title: "Feedback/Progress",
  component: Progress,
  args: { value: 64, label: "송장 일괄 출력", className: "max-w-[24rem]" },
};

export const Default = {};
export const Indeterminate = { args: { value: null, label: "준비 중" } };
export const Complete = { args: { value: 100 } };
