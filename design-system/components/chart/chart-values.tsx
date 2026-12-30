import type { ReactNode } from "react";
import { chartValue, type ChartSeries } from "./chart-series";

export interface ChartValueItem {
  key: string;
  label: ReactNode;
  value: ReactNode;
}

export function ChartValueList({ items, heading }: { items: readonly ChartValueItem[]; heading?: ReactNode }) {
  return <div data-slot="chart-values-list" className="min-w-0 text-body-sm wrap-anywhere">
    {heading}
    <dl className="grid gap-2xs">
      {items.map(item => <div key={item.key} className="flex flex-wrap justify-between gap-x-sm">
        <dt>{item.label}</dt>
        <dd className="tabular-nums">{item.value}</dd>
      </div>)}
    </dl>
  </div>;
}

export interface ChartValuesProps {
  row: object;
  series: readonly ChartSeries[];
  missing?: string;
  heading?: ReactNode;
}

export function ChartValues({ row, series, heading, missing }: ChartValuesProps) {
  return <ChartValueList heading={heading} items={series.map(item => ({
    key: item.key, label: item.label,
    value: chartValue(item, item.read ? item.read(row) : (row as Record<string, unknown>)[item.key], missing),
  }))} />;
}
