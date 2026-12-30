import { useLayoutEffect, useRef } from "react";
import { CircleAlert, Check } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { complete: "Completed", error: "Needs attention" };
const koreanLabels: typeof defaultLabels = { complete: "완료", error: "확인 필요" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

/** A step is its name, or its name with `state: "error"` when a finished step holds a value to look at again. */
export type StepperStep = string | {
  id?: string;
  label: string;
  state?: "error";
  completed?: boolean;
  error?: string;
  hint?: string;
  disabled?: boolean;
  selectable?: boolean;
};

export interface StepperProps {
  steps: StepperStep[];
  /** Zero-based index of the current step. */
  current: number;
  /** With it, every step before `current` is a button that calls it with that step's index. */
  navigation?: "previous" | "all";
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
export function Stepper({ steps, current, navigation = "previous", onStepSelect, labels, className, direction = "auto", classNames }: StepperProps) {
  const l = useLabels(allLabels, labels);
  const last = steps.length - 1;
  const list = useRef<HTMLOListElement>(null);
  const request = useRef<{ index: number; trigger: HTMLButtonElement } | null>(null);
  useLayoutEffect(() => {
    const pending = request.current;
    request.current = null;
    if (pending?.index !== current || pending.trigger.isConnected) return;
    const doc = pending.trigger.ownerDocument;
    if (doc.activeElement === doc.body) list.current?.querySelector<HTMLElement>('[aria-current="step"]')?.focus();
  }, [current]);
  return (
    <div data-slot="stepper" className={cn("@container", className)}>
      <ol ref={list} className={cn("flex flex-col", direction === "auto" && "@sm:flex-row @sm:items-center @sm:gap-xs",
        direction === "horizontal" && "flex-row items-center gap-xs", classNames?.list)}>
        {steps.map((step, i) => {
          const label = typeof step === "string" ? step : step.label;
          const config = typeof step === "string" ? undefined : step;
          const complete = config?.completed ?? i < current;
          const state = i === current ? "current" : complete ? "complete" : "upcoming";
          const error = !!config?.error || (state === "complete" && config?.state === "error");
          const selectable = !!onStepSelect && i !== current && !config?.disabled &&
            (config?.selectable ?? (navigation === "all" || i < current));

          const circle = (
            <span
              className={cn(
                "flex size-(--spacing-xl) shrink-0 items-center justify-center rounded-max border text-label-sm font-semibold",
                error && "border-danger bg-danger text-on-primary",
                !error && state === "complete" && "border-primary bg-primary text-on-primary",
                !error && state === "current" && "border-primary bg-surface text-primary",
                !error && state === "upcoming" && "border-line-strong bg-surface text-fg-subtle",
              )}
            >
              {error ? (
                // The words are in the step's visible text (`labels.error`), so the mark itself is silent.
                <PotteryIcon name="warning" glyph={CircleAlert} size="sm" />
              ) : state === "complete" ? (
                <>
                  <PotteryIcon name="check" glyph={Check} size="sm" />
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
                {config?.hint && <span className="text-label-sm text-fg-subtle">{config.hint}</span>}
                {error && (
                  <>
                    <span className="sr-only">, </span>
                    <span className="text-label-sm font-medium text-danger-fg">{config?.error || l.error}</span>
                  </>
                )}
              </span>
            </>
          );
          return (
            <li
              key={config?.id ?? i}
              aria-disabled={config?.disabled || undefined}
              tabIndex={state === "current" ? -1 : undefined}
              aria-current={state === "current" ? "step" : undefined}
              className={cn("flex min-w-0 flex-col items-start",
                direction === "auto" && "@sm:flex-1 @sm:flex-row @sm:items-center @sm:gap-xs",
                direction === "horizontal" && "flex-1 flex-row items-center gap-xs", classNames?.step)}
            >
              {selectable ? (
                <button
                  type="button"
                  onClick={event => {
                    request.current = { index: i, trigger: event.currentTarget };
                    onStepSelect(i);
                  }}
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
                    complete ? "bg-primary" : "bg-line-strong", classNames?.connector,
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
