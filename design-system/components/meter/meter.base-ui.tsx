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
    <Base.Root data-slot="meter" value={value} min={min} max={max} className={cn("cn-root", className)} aria-label={label ? undefined : props["aria-label"]}>
      {label && (
        <div className="cn-head">
          <Base.Label className="cn-label">{label}</Base.Label>
          <Base.Value className="cn-value" />
        </div>
      )}
      <Base.Track className="cn-track">
        <Base.Indicator className="cn-indicator" />
      </Base.Track>
    </Base.Root>
  );
}
