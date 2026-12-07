import * as React from "react";
import { cn } from "@/lib/utils";

export interface StepperProps {
  steps: string[];
  /** Zero-based index of the current step. */
  current: number;
  className?: string;
}

/**
 * Narrow containers put each label under its circle (MUI's alternativeLabel); from the `sm`
 * container width up, labels sit beside the circles on one line. The switch follows the space the
 * stepper gets, not the viewport, so it also fits cards and side panels.
 */
export function Stepper({ steps, current, className }: StepperProps) {
  const last = steps.length - 1;
  return (
    <div data-slot="stepper" className={cn("@container", className)}>
      <ol className="flex items-start @sm:items-center @sm:gap-xs">
        {steps.map((label, i) => {
          const state = i < current ? "complete" : i === current ? "current" : "upcoming";
          return (
            <li
              key={label}
              className="flex min-w-0 flex-1 flex-col items-center gap-2xs @sm:flex-row @sm:gap-xs @sm:last:flex-none"
              aria-current={state === "current" ? "step" : undefined}
            >
              {/* Narrow: [line in] circle [line out] on one row. Wide: the row dissolves into the li. */}
              <div className="flex w-full items-center @sm:contents">
                <span aria-hidden className={cn("h-px flex-1 @sm:hidden", i <= current ? "bg-primary" : "bg-line-strong", i === 0 && "invisible")} />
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
                <span
                  aria-hidden
                  className={cn(
                    "h-px flex-1 @sm:order-3 @sm:min-w-(--spacing-lg)",
                    i < current ? "bg-primary" : "bg-line-strong",
                    i === last && "invisible @sm:hidden",
                  )}
                />
              </div>
              <span
                className={cn(
                  "px-2xs text-center text-body-sm @sm:order-2 @sm:truncate @sm:px-0",
                  state === "upcoming" ? "text-fg-subtle" : "font-medium text-fg",
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
