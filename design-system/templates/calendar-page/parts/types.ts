/** Instants are ISO 8601 with an offset or Z. A deadline occupies no time. */
export type ScheduleEntry = {
  id: string;
  title: string;
  start: string;
} & ({ kind: "booking"; end: string } | { kind: "deadline"; end?: never });

export interface CalendarContent {
  title: string;
  /** IANA zone shared by the calendar, editor and list. */
  timeZone: string;
  /** YYYY-MM-DD in timeZone. */
  initialDate: string;
  entries: ScheduleEntry[];
}

export interface CalendarPageProps {
  content?: CalendarContent;
  status?: "ready" | "loading" | "error";
  defaultView?: "calendar" | "list";
  readOnly?: boolean;
  onRetry?: () => void;
  /** Persist and update content.entries on success. Reject to keep the editor open. Omit for a local demo. */
  onSave?: (entry: ScheduleEntry) => Promise<void>;
}
