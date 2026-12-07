import * as React from "react";
import { cn } from "@/lib/utils";

export interface StepperProps {
  steps: string[];
  /** Zero-based index of the current step. */
  current: number;
  className?: string;
}

export function Stepper({ steps, current, className }: StepperProps) {
  return (
    <ol data-slot="stepper" className={cn("flex items-center gap-xs", className)}>
      {steps.map((label, i) => {
        const state = i < current ? "complete" : i === current ? "current" : "upcoming";
        return (
          <li key={label} className="flex flex-1 items-center gap-xs last:flex-none" aria-current={state === "current" ? "step" : undefined}>
            <span
              className={cn(
                "flex size-(--spacing-xl) shrink-0 items-center justify-center rounded-max border text-label-sm font-semibold",
                state === "complete" && "border-primary bg-primary text-on-primary",
                state === "current" && "border-primary bg-surface text-primary",
                state === "upcoming" && "border-line-strong bg-surface text-fg-subtle",
              )}
            >
              {state === "complete" ? "✓" : i + 1}
            </span>
            <span className={cn("text-body-sm whitespace-nowrap", state === "upcoming" ? "text-fg-subtle" : "font-medium text-fg")}>{label}</span>
            {i < steps.length - 1 && <span aria-hidden className={cn("h-px min-w-[1.5rem] flex-1", i < current ? "bg-primary" : "bg-line-strong")} />}
          </li>
        );
      })}
    </ol>
  );
}
