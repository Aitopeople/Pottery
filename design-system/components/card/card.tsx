import * as React from "react";
import { cn } from "@/lib/utils";

const surfaces = {
  flat: "",
  filled: "rounded-lg bg-surface-subtle p-lg forced-colors:border forced-colors:border-current",
  outlined: "rounded-lg border border-line bg-surface-raised p-lg",
  elevated: "rounded-lg bg-surface-floating p-lg shadow-drag border border-transparent forced-colors:border-current",
} as const;

export interface CardProps extends React.ComponentProps<"div"> {
  /** Omit to retain the original framed card with a small shadow. */
  variant?: keyof typeof surfaces;
}

export function Card({ variant, className, ...props }: CardProps) {
  const surface = variant === undefined ? "rounded-lg border border-line bg-surface-raised p-lg shadow-sm" : surfaces[variant];
  return <div data-slot="card" data-variant={variant} className={cn("flex min-w-0 flex-col gap-md text-fg", surface, className)} {...props} />;
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex flex-col gap-2xs", className)} {...props} />;
}

export interface CardTitleProps extends React.ComponentProps<"h3"> {
  /** Level of the title heading: pick the one that fits the page outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

export function CardTitle({ headingLevel = 3, className, ...props }: CardTitleProps) {
  const Heading = `h${headingLevel}` as const;
  return <Heading className={cn("text-section-title font-semibold break-keep wrap-anywhere", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-body-sm wrap-anywhere text-fg-subtle", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("min-w-0 text-body-sm wrap-anywhere", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex flex-wrap items-center justify-end gap-sm", className)} {...props} />;
}
