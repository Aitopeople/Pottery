import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

const variants = {
  primary: ["cn-variant-primary", "cn-state-primary", "cn-target-primary"],
  secondary: ["cn-variant-secondary", "cn-state-secondary", "cn-target-secondary"],
  soft: ["cn-variant-soft", "cn-state-soft", "cn-target-soft"],
  text: ["cn-variant-text", "cn-state-text", "cn-target-text"],
  ghost: ["cn-variant-ghost", "cn-state-ghost", "cn-target-ghost"],
  danger: ["cn-variant-danger", "cn-state-danger", "cn-target-danger"],
  custom: ["", "", ""],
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
  /** custom replaces the surface only. Supply local color and interaction styles. */
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  /** Reserve a real target independently of the painted surface. auto follows the primary pointer. */
  targetSize?: "auto" | "surface" | "touch" | "spacious";
  /** Style the inner surface on reserved targets. className always styles the control. */
  surfaceClassName?: string;
  /** Align a text action with adjacent content while preserving its minimum target height. */
  flush?: boolean;
  /** Square control for a single icon. Supply aria-label or aria-labelledby. */
  iconOnly?: boolean;
  /** Keep focus while an in-flight action blocks duplicate activation. */
  loading?: boolean;
  className?: string;
}

export function Button({ unstyled = false, variant = "primary", size = "md", targetSize = "auto", surfaceClassName, flush = false, iconOnly = false, loading = false, className, ...props }: ButtonProps) {
  const reserved = !unstyled && (targetSize === "touch" || targetSize === "spacious");
  const [paint, states, targetStates] = variants[variant];
  const surface = unstyled ? undefined : cn(
    "cn-root", paint, reserved ? targetStates : states,
    iconOnly ? iconSizes[size] : sizes[size],
    reserved ? "cn-hit-press" : "cn-press", surfaceClassName,
  );
  // Keep one focusable host. Only explicit reservations add a painted child.
  return (
    <BaseButton
      data-slot="button"
      data-unstyled={unstyled || undefined}
      data-variant={unstyled ? undefined : variant}
      data-icon-only={iconOnly || undefined}
      data-flush={flush && !iconOnly || undefined}
      data-target-size={!unstyled && targetSize !== "auto" ? targetSize : undefined}
      className={unstyled ? className : reserved
        ? cn("cn-hit", "cn-frame", targetSize === "touch" ? "cn-touch" : "cn-spacious", className)
        : cn(surface, "cn-frame", targetSize === "auto" && "cn-auto", className)}
      {...props}
      disabled={loading || props.disabled}
      focusableWhenDisabled={loading || props.focusableWhenDisabled}
      aria-busy={loading || props["aria-busy"]}
    >
      {reserved
        ? <span data-slot="button-surface" data-flush={flush && !iconOnly || undefined} className={surface}>{props.children}</span>
        : props.children}
    </BaseButton>
  );
}
