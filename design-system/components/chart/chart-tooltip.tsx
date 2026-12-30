import type { ReactNode } from "react";
import type { ChartSeries } from "./chart-series";
import { ChartValueList, ChartValues, type ChartValueItem } from "./chart-values";

interface Details {
  name: string;
  items: readonly ChartValueItem[];
}

type Source<T extends object> = {
  rows: readonly T[];
  series: readonly ChartSeries[];
  label: (row: T) => string;
  missing?: string;
  /** Public tooltip content. Match by reference or a unique key, never by display label. */
  payload?: readonly { payload?: unknown }[];
  rowKey?: keyof T;
  /** For index-only events with the full dataset and a windowed plot. End is exclusive. */
  range?: { start: number; end: number };
  activeIndex?: string | number | null;
} | {
  /** Resolve the public Recharts content props directly, including non-numeric identities. */
  resolve: () => Details | null | undefined;
  fallback?: ReactNode;
};

export function ChartTooltip<T extends object>(props: Source<T> & { active?: boolean }) {
  if (!props.active) return null;
  let name: string;
  let body: ReactNode;
  if ("resolve" in props) {
    const detail = props.resolve();
    if (!detail) return props.fallback ?? null;
    name = detail.name;
    body = <ChartValueList items={detail.items} />;
  } else {
    const { activeIndex, rows, series, label, missing, payload, rowKey, range } = props;
    let row: T | undefined;
    if (payload) {
      const source = payload[0]?.payload;
      if (!source || typeof source !== "object") return null;
      const key = rowKey != null ? (source as T)[rowKey] : undefined;
      row = rows.find(r => r === source || (rowKey != null && key != null && r[rowKey] === key));
    } else {
      if (activeIndex == null || !/^(0|[1-9]\d*)$/.test(String(activeIndex))) return null;
      const { start, end } = range ?? { start: 0, end: rows.length };
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > rows.length) return null;
      const index = start + Number(activeIndex);
      if (index >= end) return null;
      row = rows[index];
    }
    if (!row) return null;
    name = label(row);
    body = <ChartValues row={row} series={series} missing={missing} />;
  }
  return <div role="status" aria-label={name} className="max-w-[min(16rem,75vw)] rounded-md border border-line bg-surface-floating p-xs text-fg shadow-hint">
    <strong>{name}</strong>{body}
  </div>;
}
