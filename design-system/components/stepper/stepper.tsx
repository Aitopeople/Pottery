import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { complete: "Completed", error: "Needs attention" };
const koreanLabels: typeof defaultLabels = { complete: "완료", error: "확인 필요" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

/** A step is its name, or its name with `state: "error"` when a finished step holds a value to look at again. */
export type StepperStep = string | { label: string; state?: "error" };

export interface StepperProps {
  steps: StepperStep[];
  /** Zero-based index of the current step. */
  current: number;
  /** With it, every step before `current` is a button that calls it with that step's index. */
  onStepSelect?: (index: number) => void;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  direction?: "auto" | "vertical" | "horizontal";
  classNames?: Partial<Record<"list" | "step" | "label" | "connector", string>>;
}

/**
 * Each step gets its own row in a narrow container. Wider lists put the steps side by side,
 * keeping long names and error messages visible at either width.
 */
export function Stepper({ steps, current, onStepSelect, labels, className, direction = "auto", classNames }: StepperProps) {
  const l = useLabels(allLabels, labels);
  const last = steps.length - 1;
  return (
    <div data-slot="stepper" className={cn("@container", className)}>
      <ol className={cn("flex flex-col", direction === "auto" && "@sm:flex-row @sm:items-center @sm:gap-xs",
        direction === "horizontal" && "flex-row items-center gap-xs", classNames?.list)}>
        {steps.map((step, i) => {
          const label = typeof step === "string" ? step : step.label;
          const state = i < current ? "complete" : i === current ? "current" : "upcoming";
          // Only a finished step can need another look: on the current step and later ones `state` is ignored.
          const error = state === "complete" && typeof step !== "string" && step.state === "error";
          const selectable = state === "complete" && onStepSelect !== undefined;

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
          const labelClass = cn(
            "min-w-0 text-start text-body-sm wrap-anywhere",
            state === "upcoming" ? "text-fg-subtle" : "font-medium text-fg",
            selectable && "group-hover/step:underline", classNames?.label,
          );
          const body = (
            <>
              {circle}
              <span className="flex min-w-0 flex-col text-start wrap-anywhere">
                <span className={labelClass}>{label}</span>
                {error && (
                  <>
                    <span className="sr-only">, </span>
                    <span className="text-label-sm font-medium text-danger-fg">{l.error}</span>
                  </>
                )}
              </span>
            </>
          );
          return (
            <li
              key={label}
              aria-current={state === "current" ? "step" : undefined}
              className={cn("flex min-w-0 flex-col items-start",
                direction === "auto" && "@sm:flex-1 @sm:flex-row @sm:items-center @sm:gap-xs",
                direction === "horizontal" && "flex-1 flex-row items-center gap-xs", classNames?.step)}
            >
              {selectable ? (
                <button
                  type="button"
                  onClick={() => onStepSelect(i)}
                  className="group/step flex min-w-0 max-w-full cursor-pointer items-center gap-xs rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {body}
                </button>
              ) : (
                <span className="flex min-w-0 max-w-full items-center gap-xs">{body}</span>
              )}
              {i < last && (
                <span
                  aria-hidden
                  className={cn(
                    "shrink-0",
                    direction !== "horizontal" && "ms-[calc(var(--spacing-xl)/2)] h-(--spacing-sm) w-px",
                    direction === "auto" && "@sm:ms-0 @sm:h-px @sm:min-w-(--spacing-xs) @sm:flex-1",
                    direction === "horizontal" && "h-px min-w-(--spacing-xs) flex-1",
                    i < current ? "bg-primary" : "bg-line-strong", classNames?.connector,
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
