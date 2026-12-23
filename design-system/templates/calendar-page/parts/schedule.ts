import { TZDate } from "react-day-picker";
import type { Format } from "@/lib/format";
import type { ScheduleEntry } from "./types";

// Calendar and DatePicker exchange local Date objects. Only their civil date matters.
export const pickerDate = (day: string) => new Date(day + "T12:00:00");
export const dayLabel = (f: Format, day: string) => f.day(pickerDate(day));
const pad = (value: number) => String(value).padStart(2, "0");
export const dayKey = (date: Date) => [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
const clock = (date: Date) => [pad(date.getHours()), pad(date.getMinutes())].join(":");

export function localParts(instant: string | number, zone: string) {
  const date = TZDate.tz(zone, typeof instant === "string" ? Date.parse(instant) : instant);
  return { day: dayKey(date), time: clock(date) };
}

/** A local clock can skip a time or show it twice. Check both offsets across the transition. */
export function toInstant(day: string, time: string, zone: string, original?: string): string | undefined {
  if (original) {
    const previous = localParts(original, zone);
    if (previous.day === day && previous.time === time) return original;
  }
  const wall = Date.parse(day + "T" + time + ":00Z");
  if (!Number.isFinite(wall)) return undefined;
  const offsets = new Set([-24, 0, 24].map(hours => TZDate.tz(zone, wall + hours * 3_600_000).getTimezoneOffset()));
  const matches: number[] = [];
  for (const offset of offsets) {
    const instant = wall + offset * 60_000;
    const local = localParts(instant, zone);
    if (local.day === day && local.time === time) matches.push(instant);
  }
  return matches.length === 1 ? new Date(matches[0]).toISOString() : undefined;
}

export function overlaps(entry: ScheduleEntry, other: ScheduleEntry) {
  return entry.kind === "booking" && other.kind === "booking" && entry.id !== other.id &&
    Date.parse(entry.start) < Date.parse(other.end) && Date.parse(other.start) < Date.parse(entry.end);
}

export function schedule(f: Format, entries: ScheduleEntry[], zone: string) {
  const time = new Intl.DateTimeFormat(f.locale, { timeZone: zone, hour: "numeric", minute: "2-digit" });
  return [...entries].sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).map(entry => {
    const start = Date.parse(entry.start);
    const day = localParts(start, zone).day;
    let when = time.format(start);
    let lastDay = day;
    if (entry.kind === "booking") {
      const end = Date.parse(entry.end);
      const endDay = localParts(end, zone).day;
      // A booking ending exactly at midnight leaves the following day free.
      lastDay = localParts(end - 1, zone).day;
      when += " – " + (day === endDay ? "" : dayLabel(f, endDay) + " · ") + time.format(end);
    }
    return { entry, day, lastDay, when };
  });
}

export type Slot = ReturnType<typeof schedule>[number];
export const onDay = (slot: Slot, day: string) => slot.day <= day && day <= slot.lastDay;
