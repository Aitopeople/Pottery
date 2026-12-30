"use client";

import * as React from "react";
import { ResponsiveContainer } from "recharts";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

export { chartColors } from "./chart-series";

export interface ChartContainerProps {
  children: React.ReactNode;
  height?: number;
  /** false delegates sizing to the child, including its native responsive mode. */
  responsive?: false | Omit<React.ComponentPropsWithRef<typeof ResponsiveContainer>, "children">;
  unstyled?: boolean | readonly ("axes" | "grid" | "tooltip")[];
  keepPlot?: boolean;
  /** A named, keyboard-accessible equivalent for this series, available even at the smallest width. */
  alternative?: { label: string; content: React.ReactNode };
  className?: string;
  "aria-label"?: string;
}

export function ChartContainer({ children, height = 240, alternative, className, responsive, unstyled, keepPlot, ...props }: ChartContainerProps) {
  const skip = (part: "axes" | "grid" | "tooltip") => unstyled === true || (unstyled && unstyled.includes(part));
  const selfSized = responsive === false;
  const plot = React.useRef<HTMLElement>(null);
  const focused = React.useRef<Element | null>(null);
  // Switching the sizing owner replaces Recharts' subtree. Restore keyboard access only
  // when that replacement removed the focused surface and focus has not moved elsewhere.
  React.useLayoutEffect(() => {
    const old = focused.current;
    if (!old || old.isConnected || document.activeElement !== document.body) return;
    focused.current = null;
    const restore = () => {
      if (document.activeElement === document.body) plot.current?.querySelector<SVGSVGElement>("svg[tabindex]")?.focus();
    };
    restore();
    if (document.activeElement === document.body) {
      const frame = requestAnimationFrame(restore);
      return () => cancelAnimationFrame(frame);
    }
  }, [selfSized]);
  const chart = (
    <figure
      data-slot="chart"
      ref={plot}
      onFocusCapture={event => { focused.current = event.target; }}
      onBlurCapture={event => { if (event.relatedTarget) focused.current = null; }}
      aria-label={props["aria-label"]}
      // recharts' accessibility layer makes the chart surface a tab stop (the arrows move the tooltip),
      // so it gets the same focus ring as Button.
      // Limit token overrides to the engine's default tick and grid colors.
      className={cn(
        "w-full min-w-0 [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-focus",
        unstyled !== true && "text-label-sm forced-colors:[&_.recharts-line-curve]:stroke-current",
        !skip("axes") && "[&_.recharts-cartesian-axis-tick-value[fill='#666']]:fill-fg-subtle! forced-colors:[&_.recharts-cartesian-axis-tick-value]:fill-current!",
        !skip("grid") && "[&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-line",
        !skip("tooltip") && "[&_.recharts-tooltip-wrapper]:outline-hidden [&_.recharts-default-tooltip]:bg-surface-floating! [&_.recharts-default-tooltip]:border-line! [&_.recharts-default-tooltip]:text-fg [&_.recharts-default-tooltip]:rounded-md [&_.recharts-default-tooltip]:shadow-hint [&_.recharts-tooltip-item]:text-fg!",
        alternative && !keepPlot && "@max-[14rem]/plot:hidden",
        className,
      )}
    >
      {selfSized ? children : <ResponsiveContainer width="100%" height={height} {...responsive}>
        {children}
      </ResponsiveContainer>}
    </figure>
  );
  return (
    <div data-slot={alternative ? "chart-group" : undefined}
      className={alternative ? "@container/plot grid min-w-0 grid-cols-1 gap-sm" : "contents"}>
      {chart}
      {alternative && <Collapsible className="flex min-w-0 flex-col">
        <CollapsibleTrigger className="max-w-full self-start">
          <span className="min-w-0 text-start wrap-anywhere">{alternative.label}</span>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div data-slot="chart-values" className="pt-sm text-body-sm tabular-nums wrap-anywhere">
            {alternative.content}
          </div>
        </CollapsibleContent>
      </Collapsible>}
    </div>
  );
}
