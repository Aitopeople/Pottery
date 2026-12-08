import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-on-primary hover:not-data-disabled:bg-primary-hover",
  secondary: "border border-line-strong bg-surface text-fg hover:not-data-disabled:bg-surface-muted",
  ghost: "bg-transparent text-fg hover:not-data-disabled:bg-surface-muted aria-[current=page]:bg-primary-subtle aria-[current=page]:text-primary-fg",
  danger: "bg-danger text-on-primary hover:not-data-disabled:bg-danger-fg",
} as const;

const sizes = {
  sm: "h-control-sm px-(--button-padding-x-sm) text-body-sm",
  md: "h-control-md px-(--button-padding-x-md) text-body-sm",
  lg: "h-control-lg px-(--button-padding-x-lg) text-body-md",
} as const;

export interface ButtonProps extends Omit<React.ComponentProps<typeof BaseButton>, "className"> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
}

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  return <BaseButton data-slot="button" className={cn("inline-flex shrink-0 items-center justify-center gap-xs rounded-(--button-radius) font-medium whitespace-nowrap select-none transition-[color,background-color,border-color,scale] duration-instant ease-out active:not-data-disabled:scale-(--motion-scale-press) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:opacity-50", variants[variant], sizes[size], className)} {...props} />;
}
