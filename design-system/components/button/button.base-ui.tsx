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

export interface ButtonProps extends Omit<React.ComponentProps<typeof BaseButton>, "className"> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
}

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  return <BaseButton data-slot="button" className={cn("cn-root", variants[variant], sizes[size], className)} {...props} />;
}
