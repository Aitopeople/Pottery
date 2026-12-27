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
  /** Use caller styles and keep the native control behavior. */
  unstyled?: boolean;
  variant?: "soft" | "outline";
  size?: "sm" | "md" | "lg";
  tone?: keyof typeof tones;
}

export function Badge({ unstyled = false, tone = "neutral", size = "md", variant = "soft", className, ...props }: BadgeProps) {
  return <span data-slot="badge" data-size={size} data-variant={variant} className={unstyled ? className : cn("cn-root", tones[tone], className)} {...props} />;
}
