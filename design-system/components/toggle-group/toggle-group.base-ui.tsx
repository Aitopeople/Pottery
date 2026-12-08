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
  if (!required) return <Base data-slot="toggle-group" className={cn("cn-root", className)} value={value} defaultValue={defaultValue} onValueChange={onValueChange} {...props} />;
  return (
    <Base
      data-slot="toggle-group"
      className={cn("cn-root", className)}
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
  return <Toggle className={cn("cn-item", className)} {...props} />;
}
