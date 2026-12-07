import * as React from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as Base } from "@base-ui/react/toggle-group";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function ToggleGroup({ className, ...props }: WithClass<React.ComponentProps<typeof Base>>) {
  return <Base data-slot="toggle-group" className={cn("inline-flex items-center gap-3xs rounded-md border border-line bg-surface p-3xs", className)} {...props} />;
}

export function ToggleGroupItem({ className, ...props }: WithClass<React.ComponentProps<typeof Toggle>>) {
  return <Toggle className={cn("inline-flex h-control-sm items-center justify-center gap-xs rounded-md px-sm text-body-sm font-medium text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-pressed:bg-surface-muted data-pressed:text-fg data-disabled:opacity-50", className)} {...props} />;
}
