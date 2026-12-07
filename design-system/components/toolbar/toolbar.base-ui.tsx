import * as React from "react";
import { Toolbar as Base } from "@base-ui/react/toolbar";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Toolbar({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return <Base.Root data-slot="toolbar" className={cn("cn-root", className)} {...props} />;
}

export function ToolbarButton({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Button>>) {
  return <Base.Button className={cn("cn-button", className)} {...props} />;
}

export function ToolbarGroup({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Group>>) {
  return <Base.Group className={cn("cn-group", className)} {...props} />;
}

export function ToolbarSeparator({ className }: { className?: string }) {
  return <Base.Separator className={cn("cn-separator", className)} />;
}
