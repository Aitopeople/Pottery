import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-on-primary hover:not-data-disabled:bg-primary-hover active:not-data-disabled:bg-primary-pressed",
  secondary: "border border-line-strong bg-surface text-fg hover:not-data-disabled:bg-surface-muted active:not-data-disabled:inset-ring-2 active:not-data-disabled:inset-ring-current",
  ghost: "bg-transparent text-fg hover:not-data-disabled:bg-surface-muted aria-[current=page]:bg-primary-subtle aria-[current=page]:text-primary-fg aria-pressed:bg-primary-subtle aria-pressed:text-primary-fg aria-pressed:inset-ring-1 aria-pressed:inset-ring-primary-fg aria-[current=page]:inset-ring-1 aria-[current=page]:inset-ring-primary-fg aria-pressed:forced-colors:underline aria-[current=page]:forced-colors:underline forced-colors:underline-offset-4 forced-colors:decoration-2 active:not-data-disabled:inset-ring-2 active:not-data-disabled:inset-ring-current",
  danger: "bg-danger text-on-primary hover:not-data-disabled:bg-danger-fg active:not-data-disabled:inset-ring-2 active:not-data-disabled:inset-ring-current",
} as const;

const sizes = {
  sm: "max-w-full min-h-control-sm py-2xs px-(--button-padding-x-sm) text-body-sm data-flush:px-0 data-flush:text-start",
  md: "max-w-full min-h-control-md py-2xs px-(--button-padding-x-md) text-body-sm data-flush:px-0 data-flush:text-start",
  lg: "max-w-full min-h-control-lg py-2xs px-(--button-padding-x-lg) text-body-md data-flush:px-0 data-flush:text-start",
} as const;

const iconSizes = {
  sm: "size-control-sm text-body-sm",
  md: "size-control-md text-body-sm",
  lg: "size-control-lg text-body-md",
} as const;

export interface ButtonProps extends Omit<React.ComponentProps<typeof BaseButton>, "className"> {
  /** Use caller styles and keep the native control behavior. */
  unstyled?: boolean;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  /** Align a text action with adjacent content while preserving its minimum target height. */
  flush?: boolean;
  /** Square control for a single icon. Supply aria-label or aria-labelledby. */
  iconOnly?: boolean;
  /** Keep focus while an in-flight action blocks duplicate activation. */
  loading?: boolean;
  className?: string;
}

export function Button({ unstyled = false, variant = "primary", size = "md", flush = false, iconOnly = false, loading = false, className, ...props }: ButtonProps) {
  return (
    <BaseButton
      data-slot="button"
      data-icon-only={iconOnly || undefined}
      data-flush={flush && !iconOnly || undefined}
      className={unstyled ? className : cn("inline-flex shrink-0 items-center justify-center gap-(--button-gap) rounded-(--button-radius) text-center font-medium wrap-anywhere select-none transition-[color,background-color,border-color,scale] duration-instant ease-out active:not-data-disabled:scale-(--motion-scale-press) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-disabled:not-aria-busy:cursor-not-allowed aria-busy:cursor-progress aria-busy:underline aria-busy:decoration-dotted aria-busy:underline-offset-4 motion-reduce:transition-none motion-reduce:active:not-data-disabled:scale-100 data-disabled:not-aria-busy:opacity-50 pointer-coarse:min-h-touch pointer-coarse:min-w-touch", variants[variant], iconOnly ? iconSizes[size] : sizes[size], className)}
      {...props}
      disabled={loading || props.disabled}
      focusableWhenDisabled={loading || props.focusableWhenDisabled}
      aria-busy={loading || props["aria-busy"]}
    />
  );
}
