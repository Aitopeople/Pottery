import { ko } from "react-day-picker/locale";
import { Calendar } from "@/components/ui/calendar";
import { useFormat } from "@/components/ui/pottery-provider";
import type { Format } from "@/lib/format";
import { dayKey, localParts, onDay, pickerDate, type Slot } from "./schedule";

export const countLabel = (f: Format, count: number) => f.count(count, {
  en: { one: "event", other: "events" }, ko: { noun: "일정", counter: "건" },
});

export function ScheduleMonth({ day, slots, zone, onSelect }: {
  day: string;
  slots: Slot[];
  zone: string;
  onSelect: (date: string) => void;
}) {
  const f = useFormat();
  const selected = pickerDate(day);
  const fullDate = new Intl.DateTimeFormat(f.locale, { dateStyle: "full" });
  return (
    <section aria-label={f.text({ en: "Choose a day", ko: "날짜 선택" })} className="min-w-0 [&>[data-slot=calendar]]:w-full">
      <Calendar
        mode="single"
        required
        defaultMonth={selected}
        selected={selected}
        // eslint-disable-next-line react-hooks/purity -- a render after midnight has to move today
        today={pickerDate(localParts(Date.now(), zone).day)}
        locale={f.locale === "ko" ? ko : undefined}
        onSelect={date => onSelect(dayKey(date))}
        modifiers={{ scheduled: date => slots.some(slot => onDay(slot, dayKey(date))) }}
        modifiersClassNames={{
          scheduled: "relative after:pointer-events-none after:absolute after:bottom-3xs after:size-(--spacing-2xs) after:rounded-full after:bg-current after:forced-colors:border",
        }}
        labels={{
          labelNav: () => f.text({ en: "Month navigation", ko: "월 이동" }),
          labelNext: () => f.text({ en: "Next month", ko: "다음 달" }),
          labelPrevious: () => f.text({ en: "Previous month", ko: "이전 달" }),
          labelDayButton: (date, modifiers) => {
            const count = slots.filter(slot => onDay(slot, dayKey(date))).length;
            return [
              fullDate.format(date),
              modifiers.today && f.text({ en: "Today", ko: "오늘" }),
              modifiers.selected && f.text({ en: "Selected", ko: "선택됨" }),
              countLabel(f, count),
            ].filter(Boolean).join(", ");
          },
        }}
      />
      <p className="mt-md text-center text-label-sm text-fg-subtle">
        <span aria-hidden className="me-2xs inline-block size-(--spacing-2xs) rounded-full bg-current align-middle forced-colors:border" />
        {f.text({ en: "Days with events", ko: "일정이 있는 날" })}
      </p>
    </section>
  );
}
