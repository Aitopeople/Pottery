import { calendarDay } from "@/lib/format";
import type { TableQueryState } from "@/lib/table-query";
import { fieldText } from "../../shared/parts/FieldColumns";
import { sampleQuery } from "../../shared/parts/sampleQuery";
import { fromDay, type QueueFilters } from "./QueueSearch";
import type { QueueContent } from "./types";

/*
 * Stands in for your server while the page shows content.rows: it answers a queue's query the way an API
 * answers `?tab=collecting&from=2026-12-01&ids=RT-1&ids=RT-2`, with one page of the tab's rows, how many match,
 * and how many wait in each stage. Replace the call in page.tsx with your own loader and pass it the same
 * `q.state`; this file can then go.
 */

export interface QueueResult<T> {
  /** The rows of this page of this tab. */
  rows: T[];
  /** How many rows of this tab match the search. */
  total: number;
  /** How many rows of each stage match the search: the tabs' counts. */
  counts: Record<string, number>;
}

/** Does the row match the search panel's conditions? The tab is not one of them: the counts cover every stage. */
function matches<T>(content: QueueContent<T>, row: T, filters: Partial<QueueFilters>, timeZone?: string): boolean {
  const needle = (filters.q ?? "").trim().toLowerCase();
  if (needle) {
    const keys = content.fields.filter((f) => f.searchable).flatMap((f) => (f.secondary ? [f.key, f.secondary] : [f.key]));
    if (!keys.some((key) => fieldText(row, key).toLowerCase().includes(needle))) return false;
  }
  const ids = (filters.ids ?? []).map((id) => id.toLowerCase());
  if (ids.length && !content.idKeys.some((key) => ids.includes(fieldText(row, key).toLowerCase()))) return false;
  const basis = content.dateBases.find((b) => b.value === filters.basis) ?? content.dateBases[0];
  const from = fromDay(filters.from);
  const to = fromDay(filters.to);
  if (basis && (from || to)) {
    // The day the reader sees in the row, which another time zone may put a day apart.
    const day = calendarDay(row[basis.key] as unknown as Date, timeZone);
    if (from && day < from) return false;
    if (to && day > to) return false;
  }
  return true;
}

export function sampleQueue<T>(content: QueueContent<T>, rows: T[], state: TableQueryState<QueueFilters>, timeZone?: string): QueueResult<T> {
  const statusKey = content.fields.find((f) => f.kind === "status")?.key;
  const stageOf = (row: T) => (statusKey ? String(row[statusKey]) : "");
  const found = rows.filter((row) => matches(content, row, state.filters, timeZone));
  const counts = Object.fromEntries(content.statuses.map((s) => [s.value, found.filter((row) => stageOf(row) === s.value).length]));
  return { ...sampleQuery(found, state, (row) => !state.tab || stageOf(row) === state.tab), counts };
}
