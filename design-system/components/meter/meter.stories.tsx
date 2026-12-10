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

const usage = {
  label: sample({ en: "Messages sent", ko: "발송 건수" }),
  max: 10000,
  valueLabel: sample({
    en: (value: number, max: number) => `${value.toLocaleString("en-US")} / ${max.toLocaleString("en-US")}`,
    ko: (value: number, max: number) => `${value.toLocaleString("ko-KR")} / ${max.toLocaleString("ko-KR")}건`,
  }),
  labels: sample({ en: { near: "Close to the limit", over: "Over the limit" }, ko: { near: "한도에 가까워요", over: "한도를 넘었어요" } }),
};

/** `valueLabel` puts the amounts where the percentage was; screen readers get the same text. */
export const ValueLabel = { args: { ...usage, value: 4200 } };
/** With `warnAt`, a value at or past that share of the range says so in words and turns the fill a warning colour. */
export const NearLimit = { args: { ...usage, value: 8200, warnAt: 0.8 } };
/** Past `max` the bar stays full; the words and the fill's colour change. */
export const OverLimit = { args: { ...usage, value: 10450, warnAt: 0.8 } };
