import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  info: "border-info-line bg-info-subtle text-info-fg",
  success: "border-success-line bg-success-subtle text-success-fg",
  warning: "border-warning-line bg-warning-subtle text-warning-fg",
  danger: "border-danger-line bg-danger-subtle text-danger-fg",
} as const;
const marks = {
  info: ["info", Info],
  success: ["check", CircleCheck],
  warning: ["warning", TriangleAlert],
  danger: ["error", CircleX],
} as const;

export interface AlertProps extends React.ComponentProps<"div"> {
  tone?: keyof typeof tones;
}

export function Alert({ tone = "info", className, children, ...props }: AlertProps) {
  return (
    <div role={tone === "danger" || tone === "warning" ? "alert" : "status"} data-slot="alert" className={cn("group/alert flex gap-sm rounded-md border p-md data-with-description:grid data-with-description:grid-cols-[minmax(0,1fr)_auto] data-with-description:gap-y-xs", tones[tone], className)} {...props}>
      <span aria-hidden className="inline-flex h-lh shrink-0 items-center group-data-with-description:col-start-2 group-data-with-description:row-start-1">
        <PotteryIcon name={marks[tone][0]} glyph={marks[tone][1]} />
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
