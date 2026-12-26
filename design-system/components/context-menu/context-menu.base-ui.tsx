import * as React from "react";
import { ContextMenu as Base } from "@base-ui/react/context-menu";
import { cn } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const ContextMenu = Base.Root;
export const ContextMenuTrigger = Base.Trigger;

export function ContextMenuContent({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>>) {
  return (
    <RegionPortal of={Base.Portal}>
      <Base.Positioner className="cn-positioner">
        <Base.Popup data-slot="context-menu" className={cn("cn-popup", className)} {...props} />
      </Base.Positioner>
    </RegionPortal>
  );
}

export function ContextMenuItem({ variant = "default", className, ...props }: WithClass<React.ComponentProps<typeof Base.Item>> & { variant?: "default" | "danger" }) {
  return <Base.Item className={cn("cn-item", variant === "danger" && "cn-danger", className)} {...props} />;
}

export function ContextMenuSeparator({ className }: { className?: string }) {
  return <Base.Separator className={cn("cn-separator", className)} />;
}
