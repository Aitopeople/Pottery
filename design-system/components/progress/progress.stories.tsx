import { Progress } from "@/components/ui/progress";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Progress",
  component: Progress,
  argTypes: {
    value: { control: { type: "number", min: 0, max: 100 } },
  },
  args: { value: 64, label: sample({ en: "File upload", ko: "파일 업로드" }), className: "max-w-[24rem]" },
};

export const Default = {};
export const Indeterminate = { args: { value: null, label: sample({ en: "Preparing", ko: "준비 중" }) } };
export const Complete = { args: { value: 100 } };
/** No visible label: `aria-label` names the bar. */
export const BarOnly = { args: { label: undefined, "aria-label": sample({ en: "File upload", ko: "파일 업로드" }) } };

export const Transfer = { render: () => <Progress label={sample({en:"Transfer",ko:"전송"})} value={32} max={80} formatValue={(v,total)=>v+" / "+total+" MB"} /> };
