import * as React from "react";
import { cn } from "@/lib/utils";

const defaultLabels = { complete: "Completed", error: "Needs attention" };

/** A step is its name, or its name with `state: "error"` when a finished step holds a value to look at again. */
export type StepperStep = string | { label: string; state?: "error" };

export interface StepperProps {
  steps: StepperStep[];
  /** Zero-based index of the current step. */
  current: number;
  /** With it, every step before `current` is a button that calls it with that step's index. */
  onStepSelect?: (index: number) => void;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

/**
 * Narrow containers put each label under its circle (MUI's alternativeLabel); from the `sm`
 * container width up, labels sit beside the circles on one line. The switch follows the space the
 * stepper gets, not the viewport, so it also fits cards and side panels.
 */
export function Stepper({ steps, current, onStepSelect, labels, className }: StepperProps) {
  const l = { ...defaultLabels, ...labels };
  const last = steps.length - 1;
  return (
    <div data-slot="stepper" className={cn("@container", className)}>
      <ol className="flex items-start @sm:items-center @sm:gap-xs">
        {steps.map((step, i) => {
          const label = typeof step === "string" ? step : step.label;
          const state = i < current ? "complete" : i === current ? "current" : "upcoming";
          // Only a finished step can need another look: on the current step and later ones `state` is ignored.
          const error = state === "complete" && typeof step !== "string" && step.state === "error";
          const selectable = state === "complete" && onStepSelect !== undefined;

          const lineIn = <span aria-hidden className={cn("h-px flex-1 @sm:hidden", i <= current ? "bg-primary" : "bg-line-strong", i === 0 && "invisible")} />;
          const circle = (
            <span
              className={cn(
                "flex size-(--spacing-xl) shrink-0 items-center justify-center rounded-max border text-label-sm font-semibold",
                state === "complete" && (error ? "border-danger bg-danger text-on-primary" : "border-primary bg-primary text-on-primary"),
                state === "current" && "border-primary bg-surface text-primary",
                state === "upcoming" && "border-line-strong bg-surface text-fg-subtle",
              )}
            >
              {error ? (
                // The words are in the step's visible text (`labels.error`), so the mark itself is silent.
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M6 2.5v4M6 9.25v.01" strokeLinecap="round" strokeLinejoin="round" /></svg>
              ) : state === "complete" ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M2.5 6.25 5 8.5l4.5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <span className="sr-only">{l.complete + ","}</span>
                </>
              ) : (
                i + 1
              )}
            </span>
          );
          const name = error ? (
            <span className="flex min-w-0 flex-col px-2xs text-center @sm:order-2 @sm:px-0 @sm:text-start">
              <span className={cn("text-body-sm font-medium text-fg @sm:truncate", selectable && "group-hover/step:underline")}>{label}</span>
              <span className="sr-only">, </span>
              <span className="text-label-sm font-medium text-danger-fg @sm:truncate">{l.error}</span>
            </span>
          ) : (
            <span
              className={cn(
                "px-2xs text-center text-body-sm @sm:order-2 @sm:truncate @sm:px-0",
                state === "upcoming" ? "text-fg-subtle" : "font-medium text-fg",
                selectable && "group-hover/step:underline",
              )}
            >
              {label}
            </span>
          );

          if (selectable) {
            // The button holds the circle and the name. Narrow, it is the whole column, lines included;
            // wide, the line to the next step sits outside it, so the focus ring wraps the step alone.
            return (
              <li key={label} className="flex min-w-0 flex-1 items-center @sm:gap-xs @sm:last:flex-none">
                <button
                  type="button"
                  onClick={() => onStepSelect(i)}
                  className={
                    "group/step flex w-full min-w-0 cursor-pointer flex-col items-center gap-2xs rounded-sm @sm:w-auto @sm:flex-row @sm:gap-xs " +
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  }
                >
                  <span className="flex w-full items-center @sm:contents">
                    {lineIn}
                    {circle}
                    <span aria-hidden className={cn("h-px flex-1 bg-primary @sm:hidden", i === last && "invisible")} />
                  </span>
                  {name}
                </button>
                {i !== last && <span aria-hidden className="hidden h-px flex-1 bg-primary @sm:block @sm:min-w-(--spacing-lg)" />}
              </li>
            );
          }
          return (
            <li
              key={label}
              className="flex min-w-0 flex-1 flex-col items-center gap-2xs @sm:flex-row @sm:gap-xs @sm:last:flex-none"
              aria-current={state === "current" ? "step" : undefined}
            >
              {/* Narrow: [line in] circle [line out] on one row. Wide: the row dissolves into the li. */}
              <div className="flex w-full items-center @sm:contents">
                {lineIn}
                {circle}
                <span
                  aria-hidden
                  className={cn(
                    "h-px flex-1 @sm:order-3 @sm:min-w-(--spacing-lg)",
                    i < current ? "bg-primary" : "bg-line-strong",
                    i === last && "invisible @sm:hidden",
                  )}
                />
              </div>
              {name}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
