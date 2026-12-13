import * as React from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as Base } from "@base-ui/react/toggle-group";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export interface ToggleGroupProps extends WithClass<React.ComponentProps<typeof Base>> {
  /** Keep one item pressed: pressing the pressed item again does nothing (a view switcher, a segmented choice). */
  required?: boolean;
}

export function ToggleGroup({ className, required, value, defaultValue, onValueChange, ...props }: ToggleGroupProps) {
  const [inner, setInner] = React.useState(defaultValue ?? []);
  const controlled = value !== undefined;
  if (!required) return <Base data-slot="toggle-group" className={cn("inline-flex min-w-0 max-w-full flex-wrap items-center gap-3xs rounded-md border border-line bg-surface p-3xs", className)} value={value} defaultValue={defaultValue} onValueChange={onValueChange} {...props} />;
  return (
    <Base
      data-slot="toggle-group"
      className={cn("inline-flex min-w-0 max-w-full flex-wrap items-center gap-3xs rounded-md border border-line bg-surface p-3xs", className)}
      value={controlled ? value : inner}
      onValueChange={(next, details) => {
        if (next.length === 0) return; // the last pressed item stays pressed
        if (!controlled) setInner(next);
        onValueChange?.(next, details);
      }}
      {...props}
    />
  );
}

export function ToggleGroupItem({ className, ...props }: WithClass<React.ComponentProps<typeof Toggle>>) {
  return <Toggle className={cn("relative inline-flex min-h-control-sm min-w-0 max-w-full items-center wrap-anywhere justify-center gap-xs rounded-md px-sm text-body-sm font-medium text-fg-subtle transition-[color,background-color,border-color,scale] duration-instant ease-out active:not-data-disabled:scale-(--motion-scale-press) hover:not-data-disabled:not-data-pressed:bg-surface-muted hover:not-data-disabled:not-data-pressed:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-pressed:bg-primary-subtle data-pressed:text-primary-fg data-pressed:after:absolute data-pressed:after:inset-x-xs data-pressed:after:bottom-3xs data-pressed:after:border-b-2 data-disabled:opacity-50", className)} {...props} />;
}
