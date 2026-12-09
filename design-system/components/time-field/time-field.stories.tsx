import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { TimeField } from "@/components/ui/time-field";
import { sample } from "@/lib/sample";

// English is the component's default text; passing it here lets the pseudo-language preview stretch it.
const labels = sample({ en: { hour: "Hour", minute: "Minute", period: "AM/PM", am: "AM", pm: "PM", empty: "Empty" }, ko: { hour: "시", minute: "분", period: "오전/오후", am: "오전", pm: "오후", empty: "비어 있음" } });

export default {
  title: "Forms/Time Field",
  component: TimeField,
  args: {
    labels,
    locale: sample({ en: "en" as const, ko: "ko" as const }),
    "aria-label": sample({ en: "Pickup time", ko: "집하 시간" }),
    className: "max-w-[10rem]",
  },
};

export const Default = {};
export const WithValue = { args: { defaultValue: "14:30" } };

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
      <FieldLabel>{sample({ en: "Pickup time", ko: "집하 시간" })}</FieldLabel>
      <TimeField labels={labels} locale={sample({ en: "en" as const, ko: "ko" as const })} defaultValue="06:30" invalid minuteStep={30} />
      <FieldDescription>{sample({ en: "Carriers pick up between 9 AM and 6 PM", ko: "택배사는 오전 9시부터 오후 6시 사이에 집하해요" })}</FieldDescription>
      <FieldError match>{sample({ en: "Choose a time between 9 AM and 6 PM", ko: "오전 9시부터 오후 6시 사이로 골라 주세요" })}</FieldError>
    </Field>
  ),
};
