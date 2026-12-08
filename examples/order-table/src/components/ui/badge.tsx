import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: "border-line bg-surface-subtle text-fg-subtle",
  primary: "border-transparent bg-primary-subtle text-primary-fg",
  success: "border-success-line bg-success-subtle text-success-fg",
  warning: "border-warning-line bg-warning-subtle text-warning-fg",
  danger: "border-danger-line bg-danger-subtle text-danger-fg",
  info: "border-info-line bg-info-subtle text-info-fg",
} as const;

export interface BadgeProps extends React.ComponentProps<"span"> {
  tone?: keyof typeof tones;
}

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn("inline-flex h-[1.375rem] items-center gap-3xs rounded-(--badge-radius) border px-xs text-label-sm font-medium whitespace-nowrap", tones[tone], className)} {...props} />;
}
