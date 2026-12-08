import * as React from "react";
import { Meter as Base } from "@base-ui/react/meter";
import { cn } from "@/lib/utils";

export interface MeterProps {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  /** Names the bar when there is no visible `label`. */
  "aria-label"?: string;
  className?: string;
}

export function Meter({ value, min = 0, max = 100, label, className, ...props }: MeterProps) {
  return (
    <Base.Root data-slot="meter" value={value} min={min} max={max} className={cn("flex w-full flex-col gap-2xs", className)} aria-label={label ? undefined : props["aria-label"]}>
      {label && (
        <div className="flex items-center justify-between text-body-sm">
          <Base.Label className="font-medium text-fg">{label}</Base.Label>
          <Base.Value className="text-fg-subtle tabular-nums" />
        </div>
      )}
      <Base.Track className="h-[0.5rem] w-full overflow-hidden rounded-max bg-surface-muted">
        <Base.Indicator className="h-full rounded-max bg-primary transition-[width]" />
      </Base.Track>
    </Base.Root>
  );
}
