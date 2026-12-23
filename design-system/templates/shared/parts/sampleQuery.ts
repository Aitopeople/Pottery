import type { TableQueryState } from "@/lib/table-query";
import type { ListResult } from "./list/types";

/*
 * Stands in for your server while the page shows content.rows: it answers a list's query the way an API
 * answers `?page=2&sort=-orderedAt`, so the page is built the way it will run on real data. Replace the call
 * in page.tsx with your own loader (React Query, SWR, a route loader) and pass it the same `q.state`; this file
 * can then go.
 */

// One order for everyone, as a database has.
const collator = new Intl.Collator("ko", { numeric: true, sensitivity: "base" });
const missing = (v: unknown) => v === null || v === undefined || v === "";

function compare(a: unknown, b: unknown): number {
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  return collator.compare(String(a), String(b));
}

/** The rows ordered by the query's sort, missing values last in either direction. */
export function sortRows<T>(rows: T[], sort: TableQueryState["sort"]): T[] {
  if (!sort) return rows;
  const sign = sort.direction === "asc" ? 1 : -1;
  const value = (row: T) => (row as Record<string, unknown>)[sort.key];
  return [...rows].sort((x, y) => {
    const a = value(x);
    const b = value(y);
    if (missing(a) || missing(b)) return missing(a) === missing(b) ? 0 : missing(a) ? 1 : -1;
    return sign * compare(a, b);
  });
}

/**
 * One page of the rows that `match`, sorted by the query's column: `{ rows, total }`, what a server's list
 * endpoint returns. A page past the last one comes back empty, as a server's would; the page moves back.
 */
export function sampleQuery<T>(rows: T[], state: Pick<TableQueryState, "page" | "pageSize" | "sort">, match?: (row: T) => boolean): ListResult<T> {
  const matched = match ? rows.filter(match) : rows;
  const start = (state.page - 1) * state.pageSize;
  return { rows: sortRows(matched, state.sort).slice(start, start + state.pageSize), total: matched.length };
}
