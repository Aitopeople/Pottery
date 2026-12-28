import * as React from "react";
import { ko } from "react-day-picker/locale";
import { DateRangePicker, type DateRangeValue } from "@/components/ui/date-range-picker";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { sample } from "@/lib/sample";

// A fixed "today", so the presets and the screenshots don't move with the calendar.
const today = new Date(2026, 11, 9);

// English is the component's default text; passing it here lets the pseudo-language preview stretch it.
const labels = sample({
  en: {
    placeholder: "Pick a period",
    presets: "Quick periods",
    today: "Today",
    yesterday: "Yesterday",
    last7: "Last 7 days",
    last30: "Last 30 days",
    thisMonth: "This month",
    lastMonth: "Last month",
    from: "Start date",
    to: "End date",
    invalid: "Enter a date like 2026-12-09",
    endBeforeStart: "The end date is before the start date",
    basis: "Date basis",
    clear: "Clear",
  },
  ko: {
    placeholder: "기간 선택",
    presets: "빠른 기간",
    today: "오늘",
    yesterday: "어제",
    last7: "최근 7일",
    last30: "최근 30일",
    thisMonth: "이번 달",
    lastMonth: "지난달",
    from: "시작일",
    to: "종료일",
    invalid: "2026-12-09처럼 입력해 주세요",
    endBeforeStart: "종료일이 시작일보다 앞서요",
    basis: "기간 기준",
    clear: "지우기",
  },
});

const lastWeek: DateRangeValue = { from: new Date(2026, 11, 3), to: today };

export default {
  title: "Forms/Date Range Picker",
  component: DateRangePicker,
  args: {
    today,
    presets: "default",
    labels,
    locale: sample({ en: undefined, ko }),
    "aria-label": sample({ en: "Date created", ko: "생성일" }),
    className: "max-w-[18rem]",
  },
};

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: `${sample({ en: "Date created", ko: "생성일" })}, ${labels.placeholder}` };
    return [
      { press: "Tab" }, { expectFocus: { ...trigger, expanded: false } },
      { press: "Enter" }, { expectFocus: { role: "button", name: labels.today } },
      { press: "Escape" }, { expectFocus: { ...trigger, expanded: false } },
    ];
  },
  args: { disabled: false, invalid: false, showPresets: true },
  argTypes: { showPresets: { control: "boolean" } },
  render: ({ showPresets, ...args }: React.ComponentProps<typeof DateRangePicker> & { showPresets: boolean }) => (
    <DateRangePicker {...args} presets={showPresets ? "default" : undefined} />
  ),
};
export const WithValue = { tags: ["reflow"], args: { defaultValue: lastWeek } };
export const Open = { tags: ["reflow"], args: { defaultValue: lastWeek, defaultOpen: true } };

/** Without presets: the inputs and the calendar only. */
export const NoPresets = { args: { presets: undefined, defaultValue: lastWeek, defaultOpen: true } };

/** Custom presets for parts of a month and year. */
export const CustomPresets = {
  args: {
    defaultOpen: true,
    presets: [
      { label: sample({ en: "This month, 1st–15th", ko: "이번 달 1~15일" }), range: (t: Date) => ({ from: new Date(t.getFullYear(), t.getMonth(), 1), to: new Date(t.getFullYear(), t.getMonth(), 15) }) },
      { label: sample({ en: "Last quarter", ko: "지난 분기" }), range: (t: Date) => ({ from: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3 - 3, 1), to: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 0) }) },
    ],
  },
};

const bases = [
  { value: "created", label: sample({ en: "Date created", ko: "생성일" }) },
  { value: "updated", label: sample({ en: "Last updated", ko: "수정일" }) },
  { value: "published", label: sample({ en: "Date published", ko: "게시일" }) },
];

function WithBasisStory(args: React.ComponentProps<typeof DateRangePicker>) {
  const [basis, setBasis] = React.useState("updated");
  return <DateRangePicker {...args} basis={{ options: bases, value: basis, onChange: setBasis }} />;
}

const basisLabel = sample({ en: "Period", ko: "기간" });

/** `basis`: which date the period is counted on, in a list in front of it. */
export const WithBasis = { args: { "aria-label": basisLabel, defaultValue: lastWeek }, render: (args: React.ComponentProps<typeof DateRangePicker>) => <WithBasisStory {...args} /> };

/** `basis` in a field too narrow for both on one row (a search panel on a phone): the trigger wraps under the list, full width. */
export const BasisNarrow = { args: { "aria-label": basisLabel, className: "max-w-[16rem]" }, render: (args: React.ComponentProps<typeof DateRangePicker>) => <WithBasisStory {...args} /> };

export const FocusVisible = { args: { autoFocus: true } };
export const Disabled = { args: { disabled: true, defaultValue: lastWeek } };

/** `invalid` inside an invalid Field: the danger border, and `aria-invalid` for screen readers. */
export const Invalid = {
  argTypes: { "aria-label": { control: false } },
  render: (args: React.ComponentProps<typeof DateRangePicker>) => (
    <Field invalid className="max-w-[18rem]">
      <FieldLabel>{sample({ en: "Date created", ko: "생성일" })}</FieldLabel>
      <DateRangePicker {...args} aria-label={undefined} invalid />
      <FieldError match>{sample({ en: "Choose a period of 90 days or less", ko: "90일 이하의 기간을 골라 주세요" })}</FieldError>
    </Field>
  ),
};

/** An end date typed before the start: the message under the inputs, and the period unchanged. */
export const TypedError = {
  args: { defaultValue: lastWeek, defaultOpen: true },
  flow: () => [
    { fill: { label: sample({ en: "End date", ko: "종료일" }), value: "2026-11-30" } },
    { press: "Enter" },
    { waitFor: { role: "textbox", name: sample({ en: "End date", ko: "종료일" }) } },
  ],
};

/** A long Korean period and a narrow field: the full period wraps onto another line. */
export const Narrow = { args: { className: "max-w-[11rem]", defaultValue: { from: new Date(2025, 0, 1), to: new Date(2026, 11, 31) } } };

export const CustomSlots = {
  args: {
    defaultOpen: true,
    "aria-label": sample({ en: "Exhibition dates", ko: "전시 일정" }),
    classNames: { trigger: "rounded-none border-b-2 font-mono", popup: "rounded-none border-2", calendar: "font-mono" },
  },
};
