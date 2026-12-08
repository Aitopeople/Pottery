import * as React from "react";
import { Progress as Base } from "@base-ui/react/progress";
import { cn } from "@/lib/utils";

const defaultLabels = { indeterminate: "Indeterminate progress" };

export interface ProgressProps {
  value: number | null;
  label?: string;
  /** Names the bar when there is no visible `label`. */
  "aria-label"?: string;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

export function Progress({ value, label, labels, className, ...props }: ProgressProps) {
  const l = { ...defaultLabels, ...labels };
  return (
    <Base.Root data-slot="progress" value={value} getAriaValueText={(formatted, raw) => (raw == null ? l.indeterminate : formatted)} className={cn("flex w-full flex-col gap-2xs", className)} aria-label={label ? undefined : props["aria-label"]}>
      {label && (
        <div className="flex items-center justify-between text-body-sm">
          <Base.Label className="font-medium text-fg">{label}</Base.Label>
          <Base.Value className="text-fg-subtle tabular-nums" />
        </div>
      )}
      <Base.Track className="h-[0.5rem] w-full overflow-hidden rounded-max bg-surface-muted">
        <Base.Indicator className="h-full rounded-max bg-primary transition-[width] motion-safe:data-indeterminate:w-1/3 motion-safe:data-indeterminate:animate-progress motion-reduce:data-indeterminate:w-full motion-reduce:data-indeterminate:opacity-50" />
      </Base.Track>
    </Base.Root>
  );
}
