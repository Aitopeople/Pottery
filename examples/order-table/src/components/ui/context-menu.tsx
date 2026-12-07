import * as React from "react";
import { ContextMenu as Base } from "@base-ui/react/context-menu";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const ContextMenu = Base.Root;
export const ContextMenuTrigger = Base.Trigger;

export function ContextMenuContent({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>>) {
  return (
    <Base.Portal>
      <Base.Positioner className="z-10 outline-hidden">
        <Base.Popup data-slot="context-menu" className={cn("min-w-[10rem] py-2xs origin-[var(--transform-origin)] rounded-md border border-line bg-surface text-fg shadow-md outline-hidden transition-[scale,opacity] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0", className)} {...props} />
      </Base.Positioner>
    </Base.Portal>
  );
}

export function ContextMenuItem({ variant = "default", className, ...props }: WithClass<React.ComponentProps<typeof Base.Item>> & { variant?: "default" | "danger" }) {
  return <Base.Item className={cn("flex cursor-default items-center gap-xs px-sm py-xs text-body-sm outline-hidden select-none data-highlighted:bg-surface-muted data-disabled:text-fg-disabled", variant === "danger" && "text-danger-fg", className)} {...props} />;
}

export function ContextMenuSeparator({ className }: { className?: string }) {
  return <Base.Separator className={cn("mx-2xs my-2xs h-px bg-line", className)} />;
}
