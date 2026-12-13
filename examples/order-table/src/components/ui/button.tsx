import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-on-primary hover:not-data-disabled:bg-primary-hover",
  secondary: "border border-line-strong bg-surface text-fg hover:not-data-disabled:bg-surface-muted",
  ghost: "bg-transparent text-fg hover:not-data-disabled:bg-surface-muted aria-[current=page]:bg-primary-subtle aria-[current=page]:text-primary-fg aria-pressed:bg-primary-subtle aria-pressed:text-primary-fg",
  danger: "bg-danger text-on-primary hover:not-data-disabled:bg-danger-fg",
} as const;

const sizes = {
  sm: "max-w-full min-h-control-sm py-2xs px-(--button-padding-x-sm) text-body-sm",
  md: "max-w-full min-h-control-md py-2xs px-(--button-padding-x-md) text-body-sm",
  lg: "max-w-full min-h-control-lg py-2xs px-(--button-padding-x-lg) text-body-md",
} as const;

const iconSizes = {
  sm: "size-control-sm text-body-sm",
  md: "size-control-md text-body-sm",
  lg: "size-control-lg text-body-md",
} as const;

export interface ButtonProps extends Omit<React.ComponentProps<typeof BaseButton>, "className"> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  /** Square control for a single icon. Supply aria-label or aria-labelledby. */
  iconOnly?: boolean;
  className?: string;
}

export function Button({ variant = "primary", size = "md", iconOnly = false, className, ...props }: ButtonProps) {
  return (
    <BaseButton
      data-slot="button"
      data-icon-only={iconOnly || undefined}
      className={cn("inline-flex shrink-0 items-center justify-center gap-xs rounded-(--button-radius) text-center font-medium wrap-anywhere select-none transition-[color,background-color,border-color,scale] duration-instant ease-out active:not-data-disabled:scale-(--motion-scale-press) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:opacity-50", variants[variant], iconOnly ? iconSizes[size] : sizes[size], className)}
      {...props}
    />
  );
}
