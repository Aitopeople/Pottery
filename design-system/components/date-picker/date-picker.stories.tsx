import * as React from "react";
import { Field, FieldError } from "@/components/ui/field";
import { DatePicker } from "@/components/ui/date-picker";
import { ko } from "react-day-picker/locale";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Date Picker",
  component: DatePicker,
  args: { locale: sample({ en: undefined, ko }), placeholder: sample({ en: "Due date", ko: "마감일" }), "aria-label": sample({ en: "Due date", ko: "마감일" }), className: "max-w-[14rem]" },
};

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "Due date", ko: "마감일" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...trigger, expanded: false } },
      { press: "Enter" }, { waitFor: { role: "grid", name: /.+/ } },
      { press: "Escape" }, { expectFocus: { ...trigger, expanded: false } },
    ];
  },
};
export const WithValue = { args: { defaultValue: new Date(2026, 11, 9) } };
export const Open = { tags: ["reflow"], args: { defaultOpen: true, defaultValue: new Date(2026, 11, 9) } };
export const FocusVisible = { args: { autoFocus: true } };
export const Disabled = { args: { disabled: true } };

/** `invalid` inside an invalid Field: the danger border, and `aria-invalid` for screen readers. */
export const Invalid = {
  render: (args: React.ComponentProps<typeof DatePicker>) => (
    <Field invalid className="max-w-[14rem]">
      <DatePicker {...args} invalid />
      <FieldError match>{sample({ en: "Choose a due date", ko: "마감일을 선택해 주세요" })}</FieldError>
    </Field>
  ),
};

export const CustomSlots = {
  args: {
    defaultOpen: true,
    "aria-label": sample({ en: "Exhibition date", ko: "전시일" }),
    placeholder: sample({ en: "Pick a date", ko: "날짜 선택" }),
    classNames: { trigger: "rounded-none border-b-2 font-mono", popup: "rounded-none border-2", calendar: "font-mono" },
  },
};

export const CalendarEntry = {
  args: {
    directInput: true, defaultOpen: true, defaultValue: new Date(2026, 11, 9),
    minDate: new Date(2026, 11, 1), maxDate: new Date(2026, 11, 31),
    isDateDisabled: (day: Date) => day.getDay() === 0,
  },
};
