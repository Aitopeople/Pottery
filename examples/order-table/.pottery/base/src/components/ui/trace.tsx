import * as React from "react";
import { cn } from "@/lib/utils";

export interface TraceStep {
  title: string;
  status: "done" | "running" | "error" | "pending";
  detail?: string;
  duration?: string;
}

const ICON = { done: "✓", running: "…", error: "!", pending: "" } as const;
const TONE = {
  done: "border-success-line bg-success-subtle text-success-fg",
  running: "border-primary bg-primary-subtle text-primary",
  error: "border-danger-line bg-danger-subtle text-danger-fg",
  pending: "border-line-strong bg-surface text-fg-subtle",
} as const;

export function Trace({ steps, className }: { steps: TraceStep[]; className?: string }) {
  const [open, setOpen] = React.useState<number | undefined>();
  return (
    <ol data-slot="trace" className={cn("flex flex-col", className)}>
      {steps.map((s, i) => (
        <li key={i} className="relative flex gap-sm pb-sm last:pb-0">
          {i < steps.length - 1 && <span aria-hidden className="absolute top-(--spacing-lg) bottom-0 left-sm w-px bg-line" />}
          <span aria-hidden className={cn("relative flex size-(--spacing-lg) shrink-0 items-center justify-center rounded-max border text-label-sm font-bold", TONE[s.status], s.status === "running" && "animate-pulse")}>
            {ICON[s.status]}
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <button
              type="button"
              disabled={!s.detail}
              aria-expanded={s.detail ? open === i : undefined}
              onClick={() => setOpen(open === i ? undefined : i)}
              className={"flex items-center justify-between gap-sm rounded-sm text-left text-body-sm text-fg disabled:cursor-default " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"}
            >
              <span className={cn(s.status === "pending" && "text-fg-subtle")}>{s.title}</span>
              {s.duration && <span className="shrink-0 text-label-sm text-fg-subtle tabular-nums">{s.duration}</span>}
            </button>
            {s.detail && open === i && <p className="mt-2xs rounded-sm bg-surface-subtle p-xs font-mono text-label-sm text-fg-subtle">{s.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
