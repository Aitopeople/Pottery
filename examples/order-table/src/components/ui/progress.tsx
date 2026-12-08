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
    <Base.Root data-slot="progress" value={value} className={cn("flex w-full flex-col gap-2xs", className)} aria-label={label ? undefined : props["aria-label"]}>
      {label && (
        <div className="flex items-center justify-between text-body-sm">
          <Base.Label className="font-medium text-fg">{label}</Base.Label>
          <Base.Value className="text-fg-subtle tabular-nums" />
        </div>
      )}
      <Base.Track className="h-[0.5rem] w-full overflow-hidden rounded-max bg-surface-muted">
        <Base.Indicator className="h-full rounded-max bg-primary transition-[width] data-indeterminate:w-full data-indeterminate:opacity-50 motion-safe:data-indeterminate:animate-pulse" />
      </Base.Track>
    </Base.Root>
  );
}
