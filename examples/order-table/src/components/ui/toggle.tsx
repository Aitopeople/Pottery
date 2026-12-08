import * as React from "react";
import { Toggle as Base } from "@base-ui/react/toggle";
import { cn } from "@/lib/utils";

export function Toggle({ className, ...props }: Omit<React.ComponentProps<typeof Base>, "className"> & { className?: string }) {
  return <Base data-slot="toggle" className={cn("inline-flex h-control-md items-center justify-center gap-xs rounded-md px-sm text-body-sm font-medium text-fg-subtle transition-[color,background-color,border-color,scale] duration-instant ease-out active:not-data-disabled:scale-(--motion-scale-press) hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-pressed:bg-surface-muted data-pressed:text-fg data-disabled:opacity-50", className)} {...props} />;
}
