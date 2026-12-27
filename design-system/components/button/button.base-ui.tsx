import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

const variants = {
  primary: "cn-variant-primary",
  secondary: "cn-variant-secondary",
  ghost: "cn-variant-ghost",
  danger: "cn-variant-danger",
} as const;

const sizes = {
  sm: "cn-size-sm",
  md: "cn-size-md",
  lg: "cn-size-lg",
} as const;

const iconSizes = {
  sm: "cn-icon-sm",
  md: "cn-icon-md",
  lg: "cn-icon-lg",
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
      className={unstyled ? className : cn("cn-root", variants[variant], iconOnly ? iconSizes[size] : sizes[size], className)}
      {...props}
      disabled={loading || props.disabled}
      focusableWhenDisabled={loading || props.focusableWhenDisabled}
      aria-busy={loading || props["aria-busy"]}
    />
  );
}
