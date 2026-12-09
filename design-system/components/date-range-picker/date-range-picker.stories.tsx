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
    "aria-label": sample({ en: "Order date", ko: "주문일" }),
    className: "max-w-[18rem]",
  },
};

export const Default = {};
export const WithValue = { args: { defaultValue: lastWeek } };
export const Open = { args: { defaultValue: lastWeek, defaultOpen: true } };

/** Without presets: the inputs and the calendar only. */
export const NoPresets = { args: { presets: undefined, defaultValue: lastWeek, defaultOpen: true } };

/** Presets of the product's own: settlement periods instead of the defaults. */
export const CustomPresets = {
  args: {
    defaultOpen: true,
    presets: [
      { label: sample({ en: "This settlement (1st–15th)", ko: "이번 정산(1–15일)" }), range: (t: Date) => ({ from: new Date(t.getFullYear(), t.getMonth(), 1), to: new Date(t.getFullYear(), t.getMonth(), 15) }) },
      { label: sample({ en: "Last quarter", ko: "지난 분기" }), range: (t: Date) => ({ from: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3 - 3, 1), to: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 0) }) },
    ],
  },
};

const bases = [
  { value: "ordered", label: sample({ en: "Order date", ko: "주문일" }) },
  { value: "paid", label: sample({ en: "Payment date", ko: "결제일" }) },
  { value: "shipped", label: sample({ en: "Ship date", ko: "출고일" }) },
];

function WithBasisStory(args: React.ComponentProps<typeof DateRangePicker>) {
  const [basis, setBasis] = React.useState("paid");
  return <DateRangePicker {...args} className={args.className ?? "max-w-[26rem]"} aria-label={sample({ en: "Period", ko: "기간" })} basis={{ options: bases, value: basis, onChange: setBasis }} />;
}

/** `basis`: which date the period is counted on, in a list in front of it. */
export const WithBasis = { args: { defaultValue: lastWeek }, render: (args: React.ComponentProps<typeof DateRangePicker>) => <WithBasisStory {...args} /> };

/** `basis` in a field too narrow for both on one row (a search panel on a phone): the trigger wraps under the list, full width. */
export const BasisNarrow = { args: { className: "max-w-[16rem]" }, render: (args: React.ComponentProps<typeof DateRangePicker>) => <WithBasisStory {...args} /> };

export const FocusVisible = { args: { autoFocus: true } };
export const Disabled = { args: { disabled: true, defaultValue: lastWeek } };

/** `invalid` inside an invalid Field: the danger border, and `aria-invalid` for screen readers. */
export const Invalid = {
  render: (args: React.ComponentProps<typeof DateRangePicker>) => (
    <Field invalid className="max-w-[18rem]">
      <FieldLabel>{sample({ en: "Order date", ko: "주문일" })}</FieldLabel>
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

/** A long Korean period and a narrow field: the text is cut with an ellipsis, never wrapped. */
export const Narrow = { args: { className: "max-w-[11rem]", defaultValue: { from: new Date(2025, 0, 1), to: new Date(2026, 11, 31) } } };
