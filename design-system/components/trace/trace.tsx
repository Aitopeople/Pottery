import { Check, Ellipsis, X } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

export interface TraceStep {
  title: string;
  status: "done" | "running" | "error" | "pending";
  detail?: string;
  duration?: string;
}

// Screen-reader text for each status; the icon itself is decorative.
const defaultLabels = { done: "Done", running: "In progress", error: "Failed", pending: "Not started" };
const koreanLabels: typeof defaultLabels = { done: "완료", running: "진행 중", error: "실패", pending: "대기" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

const ICON = {
  done: <PotteryIcon name="check" glyph={Check} size="sm" />,
  running: <PotteryIcon name="progress" glyph={Ellipsis} size="sm" />,
  error: <PotteryIcon name="error" glyph={X} size="sm" />,
  pending: null,
};
const TONE = {
  done: "border-success-line bg-success-subtle text-success-fg",
  running: "border-primary bg-primary-subtle text-primary-fg",
  error: "border-danger-line bg-danger-subtle text-danger-fg",
  pending: "border-line-strong bg-surface text-fg-subtle",
} as const;

export interface TraceProps {
  steps: TraceStep[];
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  /** Index of the step whose detail starts open. */
  defaultOpen?: number;
  className?: string;
  classNames?: Partial<Record<"step" | "connector" | "marker" | "body" | "detail", string>>;
  marker?: (step: TraceStep, index: number) => React.ReactNode;
  connected?: boolean;
}

export function Trace({ steps, labels, defaultOpen, className, classNames, marker, connected = true }: TraceProps) {
  const l = useLabels(allLabels, labels);
  const id = React.useId();
  const [open, setOpen] = React.useState<number | undefined>(defaultOpen);
  return (
    <ol data-slot="trace" className={cn("flex flex-col", className)}>
      {steps.map((s, i) => (
        <li key={i} className={cn("relative flex gap-sm pb-sm last:pb-0", classNames?.step)}>
          {connected && i < steps.length - 1 && <span aria-hidden className={cn("absolute top-(--spacing-lg) bottom-0 start-sm w-px bg-line", classNames?.connector)} />}
          <span aria-hidden className={cn("relative flex size-(--spacing-lg) shrink-0 items-center justify-center rounded-max border text-label-sm font-bold", TONE[s.status], s.status === "running" && "motion-safe:animate-pulse", classNames?.marker)}>
            {marker ? marker(s, i) : ICON[s.status]}
          </span>
          <div className={cn("flex min-w-0 flex-1 flex-col", classNames?.body)}>
            {s.detail ? (
              <button
                type="button"
                aria-expanded={open === i}
                aria-controls={open === i ? id + i : undefined}
                onClick={() => setOpen(open === i ? undefined : i)}
                className={"flex flex-wrap min-h-(--spacing-lg) min-w-(--spacing-lg) items-center justify-between gap-sm rounded-sm text-start text-body-sm text-fg " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"}
              >
                <StepText step={s} status={l[s.status]} />
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-sm text-body-sm text-fg">
                <StepText step={s} status={l[s.status]} />
              </div>
            )}
            {s.detail && open === i && (
              <p id={id + i} className={cn("mt-2xs wrap-anywhere rounded-sm bg-surface-subtle p-xs font-mono text-label-sm text-fg-subtle", classNames?.detail)}>
                {s.detail}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Title, the status for screen readers, and the duration. */
function StepText({ step, status }: { step: TraceStep; status: string }) {
  return (
    <>
      <span data-slot="trace-title" className={cn("min-w-0 wrap-anywhere", step.status === "pending" && "text-fg-subtle")}>
        {step.title}
        <span className="sr-only">{", " + status}</span>
      </span>
      {/* A space between title and duration in the accessible name; the flex container drops it visually. */}
      {step.duration && " "}
      {step.duration && <span data-slot="trace-duration" className="min-w-0 max-w-full wrap-anywhere text-label-sm text-fg-subtle tabular-nums">{step.duration}</span>}
    </>
  );
}
