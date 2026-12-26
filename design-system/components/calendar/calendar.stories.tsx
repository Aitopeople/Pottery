import * as React from "react";
import type { DateRange } from "react-day-picker";
import { ko } from "react-day-picker/locale";
import { Calendar } from "@/components/ui/calendar";
import { sample } from "@/lib/sample";

// The page's language by default; the Korean preview shows the Korean locale.
const locale = sample({ en: undefined, ko });

function Single({ disabled = false } = {}) {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2026, 11, 7));
  return <Calendar locale={locale} mode="single" disabled={disabled} selected={date} onSelect={setDate} defaultMonth={new Date(2026, 11, 1)} />;
}

export default { title: "Forms/Calendar", component: Calendar };

export const Default = {
  tags: ["reflow"],
  args: { mode: "single", disabled: false },
  argTypes: { mode: { options: ["single", "range"] } },
  render: ({ mode, disabled }: { mode: "single" | "range"; disabled: boolean }) =>
    mode === "range" ? <RangeCalendar disabled={disabled} /> : <Single disabled={disabled} />,
};

function RangeCalendar({ disabled = false } = {}) {
  const [range, setRange] = React.useState<DateRange | undefined>({ from: new Date(2026, 11, 7), to: new Date(2026, 11, 11) });
  return <Calendar locale={locale} mode="range" disabled={disabled} selected={range} onSelect={setRange} defaultMonth={new Date(2026, 11, 1)} />;
}

export const Range = { tags: ["reflow"], render: () => <RangeCalendar /> };
export const Disabled = {
  render: () => <Calendar locale={locale} mode="single" defaultMonth={new Date(2026, 11, 1)} disabled={[{ dayOfWeek: [0, 6] }, { before: new Date(2026, 11, 3) }]} />,
};
export const FocusVisible = {
  render: () => <Calendar locale={locale} mode="single" autoFocus selected={new Date(2026, 11, 7)} defaultMonth={new Date(2026, 11, 1)} />,
};
