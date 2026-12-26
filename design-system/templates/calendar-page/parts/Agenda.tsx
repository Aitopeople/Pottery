import { useId } from "react";
import { CalendarDays, Check, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { useFormat } from "@/components/ui/pottery-provider";
import { HStack, VStack } from "@/components/ui/stack";
import { dayLabel, type Slot } from "./schedule";
import { countLabel } from "./ScheduleMonth";

export function Agenda({ day, slots, selected, onSelect, onEdit, focus, message }: {
  day?: string;
  slots: Slot[];
  selected?: string;
  onSelect: (slot: Slot) => void;
  onEdit?: (slot: Slot) => void;
  focus?: "edit" | "row";
  message: string;
}) {
  const f = useFormat();
  const selectedTitle = useId();
  return (
    <VStack gap="sm" className="min-w-0">
      <HStack justify="between" wrap gap="xs">
        <h2 className="text-heading-sm font-semibold text-fg">
          {day ? dayLabel(f, day) : f.text({ en: "All events", ko: "전체 일정" })}
        </h2>
        <span className="text-body-sm text-fg-subtle" role="status">
          {day && <span className="sr-only">{dayLabel(f, day)} </span>}
          {countLabel(f, slots.length)}
        </span>
      </HStack>
      <p role="status" className="text-body-sm text-success-fg empty:sr-only">{message}</p>
      {slots.length ? (
        <ul className="divide-y divide-line-subtle border-t border-line">
          {slots.map(slot => {
            const { entry, when } = slot;
            const active = selected === entry.id;
            return (
              <li key={entry.id}>
                <Button variant="ghost" className="w-full" aria-pressed={active}
                  autoFocus={active && focus === "row"} onClick={() => onSelect(slot)}>
                  <span className="flex w-full min-w-0 flex-col gap-xs py-sm text-start">
                    <span className="flex flex-wrap items-center gap-xs">
                      <Badge tone={entry.kind === "deadline" ? "warning" : "info"}>
                        {entry.kind === "deadline" ? f.text({ en: "Deadline", ko: "마감" }) : f.text({ en: "Booking", ko: "예약" })}
                      </Badge>
                      <time dateTime={entry.start} className="min-w-0 text-body-sm font-regular text-fg-subtle tabular-nums">
                        {slot.day !== day && dayLabel(f, slot.day) + " · "}{when}
                      </time>
                      {active && <Check aria-hidden size={16} className="ms-auto shrink-0" />}
                    </span>
                    <span id={active ? selectedTitle : undefined} className="text-body-md font-semibold wrap-anywhere">{entry.title}</span>
                  </span>
                </Button>
                {active && onEdit && (
                  <div className="p-xs">
                    <Button size="sm" variant="secondary" aria-describedby={selectedTitle} autoFocus={focus === "edit"} onClick={() => onEdit(slot)}>
                      <Pencil aria-hidden size={16} />
                      {f.text({ en: "Edit event", ko: "일정 수정" })}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty headingLevel={3} icon={<CalendarDays />} title={f.text({ en: "No events", ko: "일정이 없어요" })}
          description={f.text({ en: "Choose another day or check the list.", ko: "다른 날짜를 선택하거나 목록을 확인해 보세요." })} />
      )}
    </VStack>
  );
}
