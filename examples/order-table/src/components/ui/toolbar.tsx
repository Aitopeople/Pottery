import * as React from "react";
import { Toolbar as Base } from "@base-ui/react/toolbar";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Toolbar({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return <Base.Root data-slot="toolbar" className={cn("flex min-w-0 max-w-full flex-wrap items-center gap-3xs rounded-md border border-line bg-surface p-3xs data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch", className)} {...props} />;
}

export function ToolbarButton({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Button>>) {
  return <Base.Button className={cn("relative inline-flex min-h-control-sm min-w-0 max-w-full items-center wrap-anywhere justify-center gap-xs rounded-md px-sm text-body-sm font-medium text-fg-subtle transition-colors hover:not-data-disabled:not-data-pressed:bg-surface-muted hover:not-data-disabled:not-data-pressed:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-pressed:bg-primary-subtle data-pressed:text-primary-fg data-pressed:after:absolute data-pressed:after:inset-x-xs data-pressed:after:bottom-3xs data-pressed:after:border-b-2 data-disabled:opacity-50", className)} {...props} />;
}

export function ToolbarGroup({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Group>>) {
  return <Base.Group className={cn("flex min-w-0 max-w-full flex-wrap items-center gap-3xs data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch", className)} {...props} />;
}

export function ToolbarSeparator({ className }: { className?: string }) {
  return <Base.Separator className={cn("mx-2xs h-(--spacing-md) w-px bg-line data-[orientation=horizontal]:mx-0 data-[orientation=horizontal]:my-2xs data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-auto", className)} />;
}
