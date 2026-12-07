import * as React from "react";
import { Progress as Base } from "@base-ui/react/progress";
import { cn } from "@/lib/utils";

export interface ProgressProps {
  value: number | null;
  label?: string;
  className?: string;
}

export function Progress({ value, label, className }: ProgressProps) {
  return (
    <Base.Root data-slot="progress" value={value} className={cn("cn-root", className)}>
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
