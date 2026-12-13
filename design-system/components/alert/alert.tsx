import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  info: "border-info-line bg-info-subtle text-info-fg",
  success: "border-success-line bg-success-subtle text-success-fg",
  warning: "border-warning-line bg-warning-subtle text-warning-fg",
  danger: "border-danger-line bg-danger-subtle text-danger-fg",
} as const;
// Status marks drawn inside the circle; decorative, since the role and the text carry the meaning.
const marks = {
  info: "M6 5.5v3.5M6 3.25v.01",
  success: "M3.25 6.25 5.25 8.25l3.5-4",
  warning: "M6 3v3.75M6 8.75v.01",
  danger: "M3.25 3.25l5.5 5.5m0-5.5-5.5 5.5",
} as const;

export interface AlertProps extends React.ComponentProps<"div"> {
  tone?: keyof typeof tones;
}

export function Alert({ tone = "info", className, children, ...props }: AlertProps) {
  return (
    <div role={tone === "danger" || tone === "warning" ? "alert" : "status"} data-slot="alert" className={cn("group/alert flex gap-sm rounded-md border p-md data-with-description:grid data-with-description:grid-cols-[minmax(0,1fr)_auto] data-with-description:gap-y-xs", tones[tone], className)} {...props}>
      <span aria-hidden className="flex size-(--spacing-lg) shrink-0 items-center justify-center rounded-max border border-current text-label-sm font-bold group-data-with-description/alert:col-start-2 group-data-with-description/alert:row-start-1">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d={marks[tone]} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div className="flex min-w-0 flex-col gap-3xs group-data-with-description/alert:contents">{children}</div>
    </div>
  );
}

export function AlertTitle({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-body-sm font-semibold", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-body-sm text-fg", className)} {...props} />;
}
