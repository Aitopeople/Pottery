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
      className={cn(
        "w-full text-label-sm [&_.recharts-cartesian-axis-tick_text]:fill-fg-subtle [&_.recharts-cartesian-grid_line]:stroke-line [&_.recharts-tooltip-wrapper]:outline-hidden",
        className,
      )}
    >
      <ResponsiveContainer width="100%" height={height}>
        {children}
      </ResponsiveContainer>
    </figure>
  );
}
