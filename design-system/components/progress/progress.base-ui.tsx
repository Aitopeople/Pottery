import * as React from "react";
import { Progress as Base } from "@base-ui/react/progress";
import { cn } from "@/lib/utils";

export interface ProgressProps {
  value: number | null;
  label?: string;
  /** Names the bar when there is no visible `label`. */
  "aria-label"?: string;
  className?: string;
}

export function Progress({ value, label, className, ...props }: ProgressProps) {
  return (
    <Base.Root data-slot="progress" value={value} className={cn("cn-root", className)} aria-label={label ? undefined : props["aria-label"]}>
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
