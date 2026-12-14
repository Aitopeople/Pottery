import * as React from "react";
import { ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

/** Series colors come from the extendable graphic tokens, so products can recolor charts without forking. */
export const chartColors = ["var(--color-graphic-1)", "var(--color-graphic-2)", "var(--color-graphic-3)"];

export interface ChartContainerProps {
  children: React.ReactElement;
  height?: number;
  className?: string;
  "aria-label"?: string;
}

export function ChartContainer({ children, height = 240, className, ...props }: ChartContainerProps) {
  return (
    <figure
      data-slot="chart"
      aria-label={props["aria-label"]}
      // recharts' accessibility layer makes the chart surface a tab stop (the arrows move the tooltip),
      // so it gets the same focus ring as Button.
      // Recharts writes the tick fill inline. Override it on the label itself, including in forced colors.
      className={cn(
        "w-full min-w-0 text-label-sm forced-colors:[&_.recharts-line-curve]:stroke-current [&_.recharts-cartesian-axis-tick-value]:fill-fg-subtle! forced-colors:[&_.recharts-cartesian-axis-tick-value]:fill-current! [&_.recharts-cartesian-grid_line]:stroke-line [&_.recharts-tooltip-wrapper]:outline-hidden [&_.recharts-default-tooltip]:bg-surface-floating! [&_.recharts-default-tooltip]:border-line! [&_.recharts-default-tooltip]:text-fg [&_.recharts-default-tooltip]:rounded-md [&_.recharts-default-tooltip]:shadow-hint [&_.recharts-tooltip-item]:text-fg! [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-focus",
        className,
      )}
    >
      <ResponsiveContainer width="100%" height={height}>
        {children}
      </ResponsiveContainer>
    </figure>
  );
}
