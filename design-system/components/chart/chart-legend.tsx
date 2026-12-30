import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ChartSeries } from "./chart-series";

export interface ChartLegendProps {
  series: readonly ChartSeries[];
  vertical?: boolean;
  className?: string;
  hiddenKeys?: readonly string[];
  onActivate?: (key: string) => void;
  onHighlight?: (key: string | null) => void;
  renderMark?: (item: ChartSeries) => ReactNode;
  value?: (item: ChartSeries) => ReactNode;
}

function mark(item: ChartSeries) {
  return <svg aria-hidden width="24" height="12" className="shrink-0 forced-colors:fill-current" fill={item.color}>
    {item.mark === "dot" ? <circle cx="12" cy="6" r="5" /> : item.mark === "bar" ? <rect x="5" y="1" width="14" height="10" /> :
      <path d="M0 6H24" stroke={item.color} strokeWidth="2" strokeDasharray={item.dash} className="forced-colors:stroke-current" />}
  </svg>;
}

export function ChartLegend({ series, vertical, hiddenKeys = [], onActivate, onHighlight, renderMark = mark, value, className }: ChartLegendProps) {
  return <ul data-slot="chart-legend" data-chart-values={value ? "legend" : undefined}
    className={cn("flex min-w-0 gap-x-md gap-y-xs text-body-sm", vertical ? "flex-col" : "flex-wrap", className)}>
    {series.map(item => {
      const visible = !hiddenKeys.includes(item.key);
      const content = <>{renderMark(item)}<span className={cn("min-w-0 wrap-anywhere", !visible && "line-through")}>{item.label}</span>
        {value && <span className="ms-auto tabular-nums wrap-anywhere">{value(item)}</span>}</>;
      return <li key={item.key} className="min-w-0 max-w-full focus-visible:outline-2 focus-visible:outline-focus"
        tabIndex={onHighlight && !onActivate ? 0 : undefined}
        onFocus={() => onHighlight?.(item.key)} onBlur={() => onHighlight?.(null)}
        onPointerEnter={event => { if (event.pointerType !== "touch") onHighlight?.(item.key); }}
        onPointerLeave={() => onHighlight?.(null)}>
        {onActivate ? <button type="button" aria-pressed={visible}
          className="flex min-h-control-sm w-full items-center gap-xs rounded-sm text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-touch"
          onClick={() => onActivate(item.key)}>{content}</button>
          : <div className="flex items-center gap-xs">{content}</div>}
      </li>;
    })}
  </ul>;
}
