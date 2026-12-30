import type { ReactNode } from "react";

/** Use the same scale or mark factory as the plot. Labels can be ranges or exact values. */
export function ChartScaleLegend<T>({ label, stops, mark, format, ramp }: {
  label: string;
  stops: readonly T[];
  mark?: (stop: T, index: number) => ReactNode;
  format: (stop: T, index: number) => ReactNode;
  ramp?: ReactNode;
}) {
  return <div data-slot="chart-scale-legend" className="grid min-w-0 gap-xs text-label-sm">
    <span>{label}</span>
    {ramp && <div aria-hidden>{ramp}</div>}
    <ul aria-label={label} className="flex min-w-0 flex-wrap items-center justify-between gap-xs tabular-nums">
      {stops.map((stop, i) => <li key={i} className="flex min-w-0 items-center gap-xs wrap-anywhere">
        {mark && <span aria-hidden>{mark(stop, i)}</span>}{format(stop, i)}
      </li>)}
    </ul>
  </div>;
}
