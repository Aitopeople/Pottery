import * as React from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as Base } from "@base-ui/react/toggle-group";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function ToggleGroup({ className, ...props }: WithClass<React.ComponentProps<typeof Base>>) {
  return <Base data-slot="toggle-group" className={cn("cn-root", className)} {...props} />;
}

export function ToggleGroupItem({ className, ...props }: WithClass<React.ComponentProps<typeof Toggle>>) {
  return <Toggle className={cn("cn-item", className)} {...props} />;
}
