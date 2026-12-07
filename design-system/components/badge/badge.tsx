import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: "cn-tone-neutral",
  primary: "cn-tone-primary",
  success: "cn-tone-success",
  warning: "cn-tone-warning",
  danger: "cn-tone-danger",
  info: "cn-tone-info",
} as const;

export interface BadgeProps extends React.ComponentProps<"span"> {
  tone?: keyof typeof tones;
}

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn("cn-root", tones[tone], className)} {...props} />;
}
