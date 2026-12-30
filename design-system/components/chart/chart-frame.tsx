import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ChartSeries } from "./chart-series";

export interface ChartFrameProps {
  heading?: ReactNode;
  description?: ReactNode;
  summary?: ReactNode;
  detail?: ReactNode;
  actions?: ReactNode;
  legend?: ReactNode;
  placement?: "top" | "bottom" | "start" | "end";
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** Optional descriptions for inspection. Never send raw records to the inspector. */
  series?: readonly ChartSeries[];
  axisSummary?: string;
  missingLabel?: string;
}

export function ChartFrame({ heading, description, summary, detail, actions, legend, placement = "bottom", children, footer,
  className, series, axisSummary, missingLabel }: ChartFrameProps) {
  const side = placement === "start" || placement === "end";
  const key = legend != null && <div data-slot="chart-key" className="min-w-0">{legend}</div>;
  return (
    <div data-slot="chart-frame" className={cn("@container/chart grid min-w-0 grid-cols-1 gap-sm text-body-sm wrap-anywhere", className)}
      data-chart-position={legend != null ? placement : undefined}
      data-chart-series={series?.length ? JSON.stringify(series.map(({ label, color, unit }) => ({ label, color, unit }))) : undefined}
      data-chart-axis={axisSummary} data-chart-missing={missingLabel}>
      {(heading != null || actions != null || description != null) && (
        <div className="flex flex-wrap items-start justify-between gap-sm">
          <div className="min-w-0">
            {heading}
            {description != null && <div className="text-fg-subtle">{description}</div>}
          </div>
          {actions}
        </div>
      )}
      {summary != null && <div data-slot="chart-summary" className="min-w-0">{summary}</div>}
      <div className={cn("grid grid-cols-1 items-center gap-sm", side && legend != null && (
        placement === "start" ? "@[32rem]/chart:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" : "@[32rem]/chart:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      ))}>
        {placement === "top" && key}
        <div className={cn("min-w-0", placement === "start" && legend != null && "@[32rem]/chart:order-last")}>{children}</div>
        {placement !== "top" && key}
      </div>
      {detail != null && <div data-slot="chart-detail" className="min-w-0">{detail}</div>}
      {footer != null && <div className="min-w-0">{footer}</div>}
    </div>
  );
}
