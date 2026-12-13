import { Meter } from "@/components/ui/meter";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Meter",
  component: Meter,
  argTypes: {
    value: { control: { type: "number", min: 0, max: 100000 } },
    max: { control: { type: "number", min: 1, max: 100000 } },
    warnAt: { control: { type: "number", min: 0, max: 1, step: 0.01 } },
  },
  args: { value: 72, label: sample({ en: "Storage used", ko: "저장 공간 사용량" }), className: "max-w-[24rem]" },
};

export const Default = {};
/** No visible label: `aria-label` names the bar. */
export const BarOnly = { args: { label: undefined, "aria-label": sample({ en: "Storage used", ko: "저장 공간 사용량" }) } };

const usage = {
  label: sample({ en: "API requests", ko: "API 요청 수" }),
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
