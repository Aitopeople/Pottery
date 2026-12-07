import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  info: "border-info-line bg-info-subtle text-info-fg",
  success: "border-success-line bg-success-subtle text-success-fg",
  warning: "border-warning-line bg-warning-subtle text-warning-fg",
  danger: "border-danger-line bg-danger-subtle text-danger-fg",
} as const;
const icons = { info: "i", success: "✓", warning: "!", danger: "!" } as const;

export interface AlertProps extends React.ComponentProps<"div"> {
  tone?: keyof typeof tones;
}

export function Alert({ tone = "info", className, children, ...props }: AlertProps) {
  return (
    <div role={tone === "danger" || tone === "warning" ? "alert" : "status"} data-slot="alert" className={cn("flex gap-sm rounded-md border p-md", tones[tone], className)} {...props}>
      <span aria-hidden className="flex size-(--spacing-lg) shrink-0 items-center justify-center rounded-max border border-current text-label-sm font-bold">
        {icons[tone]}
      </span>
      <div className="flex flex-col gap-3xs">{children}</div>
    </div>
  );
}

export function AlertTitle({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-body-sm font-semibold", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-body-sm text-fg", className)} {...props} />;
}
