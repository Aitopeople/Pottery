import * as React from "react";
import { layoutClass } from "@/lib/layout";
import { cn } from "@/lib/utils";

const surfaces = {
  plain: "py-sm",
  muted: "rounded-md bg-surface-subtle p-md",
  outlined: "rounded-md border border-line bg-surface p-md",
} as const;

export interface ItemProps extends React.ComponentProps<"div"> {
  align?: "start" | "center" | "baseline" | "end" | "stretch";
  direction?: "row" | "column" | "row-reverse" | "column-reverse";
  variant?: keyof typeof surfaces;
}

export function Item({ align, direction, variant = "outlined", className, ...props }: ItemProps) {
  return <div data-slot="item" data-variant={variant} className={cn("flex min-w-0 flex-wrap items-center gap-md",
    direction === "column" || direction === "column-reverse" ? "[--item-basis:auto]" : "[--item-basis:7em]",
    surfaces[variant], layoutClass("align", align), layoutClass("direction", direction), className)} {...props} />;
}

export function ItemMedia({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex shrink-0 items-center justify-center text-fg-subtle", className)} {...props} />;
}

export function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-w-0 grow basis-(--item-basis) flex-col gap-3xs", className)} {...props} />;
}

export function ItemTitle({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("wrap-anywhere text-body-sm font-medium text-fg", className)} {...props} />;
}

export function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("wrap-anywhere text-label-sm text-fg-subtle", className)} {...props} />;
}

export function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex max-w-full flex-wrap items-center gap-xs", className)} {...props} />;
}
