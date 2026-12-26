import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { TimeField } from "@/components/ui/time-field";
import { sample, sampleLocale } from "@/lib/sample";

// English is the component's default text; passing it here lets the pseudo-language preview stretch it.
const labels = sample({
  en: { hour: "Hour", minute: "Minute", period: "AM/PM", am: "AM", pm: "PM", empty: "Empty", choose: "Choose time", done: "Done" },
  ko: { hour: "시", minute: "분", period: "오전/오후", am: "오전", pm: "오후", empty: "비어 있음", choose: "시간 선택", done: "완료" },
});

export default {
  title: "Forms/Time Field",
  component: TimeField,
  argTypes: { hourCycle: { options: [12, 24] }, minuteStep: { options: [1, 5, 10, 15, 30] } },
  args: {
    labels,
    locale: sampleLocale(),
    "aria-label": sample({ en: "Start time", ko: "시작 시각" }),
    className: "max-w-[10rem]",
  },
};

export const Default = { args: { disabled: false, invalid: false, hourCycle: 12, minuteStep: 1 } };
export const WithValue = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: labels.choose };
    const order = sampleLocale() === "ko"
      ? [labels.period, labels.hour, labels.minute]
      : [labels.hour, labels.minute, labels.period];
    return [
      { press: "Tab" }, { press: "Tab" }, { press: "Tab" }, { press: "Tab" },
      { expectFocus: { ...trigger, expanded: false } },
      ...order.flatMap((name, index) => [
        { press: index === 0 ? "Enter" : "Tab" }, { expectFocus: { role: "combobox", name } },
      ]),
      { press: "Escape" }, { expectFocus: { ...trigger, expanded: false } },
    ];
  },
  args: { defaultValue: "14:30" },
};

export const PickerOpen = {
  tags: ["reflow"],
  args: { defaultValue: "14:30", minuteStep: 15 },
  flow: () => [
    { click: { role: "button", name: labels.choose } },
    { waitFor: { role: "combobox", name: labels.minute } },
  ],
};

/** `hourCycle={24}`: no AM/PM, hours 0–23. */
export const Hour24 = { args: { hourCycle: 24, defaultValue: "21:05" } };

/** `minuteStep={15}`: the arrow keys move minutes by 15, and a typed minute is rounded down to it. */
export const MinuteStep = { args: { minuteStep: 15, defaultValue: "09:45" } };

export const FocusVisible = { args: { autoFocus: true, defaultValue: "09:00" } };
export const Disabled = { args: { disabled: true, defaultValue: "18:00" } };

/** In a Field: the label names the group, the description and error describe it. */
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[16rem]">
      <FieldLabel>{sample({ en: "Start time", ko: "시작 시각" })}</FieldLabel>
      <TimeField labels={labels} locale={sample({ en: "en" as const, ko: "ko" as const })} defaultValue="06:30" invalid minuteStep={30} />
      <FieldDescription>{sample({ en: "Available from 9 AM to 6 PM", ko: "오전 9시부터 오후 6시까지 선택할 수 있어요" })}</FieldDescription>
      <FieldError match>{sample({ en: "Choose a time between 9 AM and 6 PM", ko: "오전 9시부터 오후 6시 사이로 골라 주세요" })}</FieldError>
    </Field>
  ),
};
