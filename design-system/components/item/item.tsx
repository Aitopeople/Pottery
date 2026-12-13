import * as React from "react";
import { cn } from "@/lib/utils";

export function Item({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item" className={cn("flex min-w-0 flex-wrap items-center gap-md rounded-md border border-line bg-surface p-md", className)} {...props} />;
}

export function ItemMedia({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex shrink-0 items-center justify-center text-fg-subtle", className)} {...props} />;
}

export function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-w-0 grow basis-[7em] flex-col gap-3xs", className)} {...props} />;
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
