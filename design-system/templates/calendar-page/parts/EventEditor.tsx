import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ko } from "react-day-picker/locale";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/ui/field";
import { Grid } from "@/components/ui/grid";
import { HStack, VStack } from "@/components/ui/stack";
import { TimeField } from "@/components/ui/time-field";
import { formatLocale } from "@/lib/format";
import { sample } from "@/lib/sample";
import { dayKey, localParts, overlaps, pickerDate, toInstant } from "./schedule";
import type { ScheduleEntry } from "./types";

type Issue = { field: "title" | "startDate" | "startTime" | "endDate" | "endTime" | "save"; text: string };
type Moment = { day: string; time: string | null };

export function EventEditor({ original, day, zone, entries, changed, onCancel, onSave }: {
  original?: ScheduleEntry;
  day: string;
  zone: string;
  entries: ScheduleEntry[];
  changed: boolean;
  onCancel: () => void;
  onSave: (entry: ScheduleEntry) => Promise<void>;
}) {
  const [kind, setKind] = useState<ScheduleEntry["kind"]>(original?.kind ?? "booking");
  const [title, setTitle] = useState(original?.title ?? "");
  const [start, setStart] = useState<Moment>(() => original ? localParts(original.start, zone) : { day, time: "09:00" });
  const [end, setEnd] = useState<Moment>(() => original?.end ? localParts(original.end, zone) : { day, time: "10:00" });
  const [issue, setIssue] = useState<Issue>();
  const [pending, setPending] = useState(false);
  const id = useRef(original?.id);
  const form = useRef<HTMLFormElement>(null);
  const save = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    // Enter in the title can leave focus on the document while the field is disabled.
    if (issue?.field === "save" && document.activeElement === document.body) save.current?.focus();
  }, [issue]);
  const booking = kind === "booking";
  const titleLabel = sample({ en: "Event title", ko: "일정 제목" });

  function fail(field: Issue["field"], text: string) {
    setIssue({ field, text });
    form.current?.querySelector<HTMLElement>('[data-input="' + field + '"] :is(input, button, [role=spinbutton])')?.focus();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || changed) return;
    if (!title.trim()) return fail("title", sample({ en: "Enter an event title.", ko: "일정 제목을 입력해 주세요." }));
    const dateRequired = sample({ en: "Choose a date.", ko: "날짜를 선택해 주세요." });
    const timeRequired = sample({ en: "Enter an hour and minute.", ko: "시와 분을 입력해 주세요." });
    const transition = sample({
      en: "This time is skipped or repeated when the clocks change. Choose a different time.",
      ko: "시계 변경으로 없거나 두 번 나타나는 시각이에요. 다른 시각을 선택해 주세요.",
    });
    if (!start.day) return fail("startDate", dateRequired);
    if (!start.time) return fail("startTime", timeRequired);
    const from = toInstant(start.day, start.time, zone, original?.start);
    if (!from) return fail("startTime", transition);
    id.current ??= crypto.randomUUID();
    const base = { id: id.current, title: title.trim(), start: from };
    let next: ScheduleEntry;
    if (booking) {
      if (!end.day) return fail("endDate", dateRequired);
      if (!end.time) return fail("endTime", timeRequired);
      const until = toInstant(end.day, end.time, zone, original?.end);
      if (!until) return fail("endTime", transition);
      if (Date.parse(until) <= Date.parse(from)) return fail(end.day < start.day ? "endDate" : "endTime", sample({
        en: "Choose an end after the start. For an overnight booking, change the end date.",
        ko: "시작 이후로 종료 시각을 지정해 주세요. 자정을 넘기면 종료일도 바꿔 주세요.",
      }));
      next = { ...base, kind: "booking", end: until };
      const conflict = entries.find(entry => overlaps(next, entry));
      if (conflict) return fail("startTime", sample({
        en: "This overlaps “" + conflict.title + "”. Choose another time.",
        ko: "‘" + conflict.title + "’ 예약과 겹쳐요. 다른 시간을 선택해 주세요.",
      }));
    } else next = { ...base, kind: "deadline" };
    setIssue(undefined);
    setPending(true);
    try {
      await onSave(next);
    } catch {
      setPending(false);
      setIssue({ field: "save", text: sample({ en: "Your changes are still here. Try saving again.", ko: "입력한 내용은 남아 있어요. 다시 저장해 주세요." }) });
    }
  }

  function fields(position: "start" | "end", value: Moment, update: (next: Moment) => void) {
    const dateError = issue?.field === position + "Date";
    const timeError = issue?.field === position + "Time";
    const first = position === "start";
    const dateLabel = !booking ? sample({ en: "Due date", ko: "마감일" })
      : first ? sample({ en: "Start date", ko: "시작일" }) : sample({ en: "End date", ko: "종료일" });
    const timeLabel = !booking ? sample({ en: "Due time", ko: "마감 시각" })
      : first ? sample({ en: "Start time", ko: "시작 시각" }) : sample({ en: "End time", ko: "종료 시각" });
    return (
      <Grid columns={{ base: 1, md: 2 }} gap="sm">
        <Field invalid={dateError} data-input={position + "Date"}>
          <FieldLabel>{dateLabel}</FieldLabel>
          <DatePicker aria-label={dateLabel} disabled={pending} invalid={dateError} locale={formatLocale() === "ko" ? ko : undefined}
            placeholder={sample({ en: "Choose date", ko: "날짜 선택" })} captionLayout="label"
            value={value.day ? pickerDate(value.day) : undefined}
            onChange={date => { update({ ...value, day: date ? dayKey(date) : "" }); setIssue(undefined); }} />
          {dateError && <FieldError match>{issue.text}</FieldError>}
        </Field>
        <Field invalid={timeError} data-input={position + "Time"}>
          <FieldLabel>{timeLabel}</FieldLabel>
          <TimeField aria-label={timeLabel} disabled={pending} hourCycle={24} invalid={timeError} value={value.time}
            labels={{ ...sample({ en: { hour: "Hour", minute: "Minute", empty: "Empty" }, ko: { hour: "시", minute: "분", empty: "비어 있음" } }), choose: timeLabel }}
            onChange={time => { update({ ...value, time }); setIssue(undefined); }} />
          {timeError && <FieldError match>{issue.text}</FieldError>}
        </Field>
      </Grid>
    );
  }

  return (
    <form ref={form} noValidate onSubmit={submit} className="mx-auto w-full max-w-(--container-md)">
      <VStack gap="md">
        {changed && !pending && (
          <Alert tone="warning">
            <AlertTitle>{sample({ en: "This event changed elsewhere", ko: "다른 곳에서 일정을 변경했어요" })}</AlertTitle>
            <AlertDescription>{sample({ en: "Copy your changes, then cancel and reopen the latest event.", ko: "입력한 내용을 복사한 뒤 취소하고 최신 일정을 다시 열어 주세요." })}</AlertDescription>
          </Alert>
        )}
        {!original && (
          <HStack gap="xs" wrap>
            <Button type="button" variant="ghost" disabled={pending} aria-pressed={booking}
              onClick={() => { setKind("booking"); setIssue(undefined); }}>{sample({ en: "Booking", ko: "예약" })}</Button>
            <Button type="button" variant="ghost" disabled={pending} aria-pressed={!booking}
              onClick={() => { setKind("deadline"); setIssue(undefined); }}>{sample({ en: "Deadline", ko: "마감" })}</Button>
          </HStack>
        )}
        <Field invalid={issue?.field === "title"} data-input="title">
          <FieldLabel>{titleLabel}</FieldLabel>
          {/* Name controls from the same visible text. Firefox can crash resolving label ID references after a failed save. */}
          <FieldControl aria-label={titleLabel} aria-labelledby={undefined} autoFocus disabled={pending} required value={title}
            onValueChange={text => { setTitle(text); setIssue(undefined); }} />
          {issue?.field === "title" && <FieldError match>{issue.text}</FieldError>}
        </Field>
        {fields("start", start, setStart)}
        {booking && fields("end", end, setEnd)}
        {issue?.field === "save" && (
          <Alert tone="danger">
            <AlertTitle>{sample({ en: "Couldn't save the event", ko: "일정을 저장하지 못했어요" })}</AlertTitle>
            <AlertDescription>{issue.text}</AlertDescription>
          </Alert>
        )}
        <HStack wrap gap="xs" justify="end">
          <Button type="button" variant="secondary" disabled={pending} onClick={onCancel}>{sample({ en: "Cancel", ko: "취소" })}</Button>
          <Button ref={save} type="submit" disabled={changed} loading={pending}>
            {pending ? sample({ en: "Saving…", ko: "저장 중…" }) : sample({ en: "Save", ko: "저장" })}
          </Button>
        </HStack>
      </VStack>
    </form>
  );
}
