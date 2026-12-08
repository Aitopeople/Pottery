import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";

export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;

export interface DropdownMenuContentProps extends Omit<React.ComponentProps<typeof Menu.Popup>, "className"> {
  align?: "start" | "center" | "end";
  sideOffset?: number;
  className?: string;
}

export function DropdownMenuContent({ align = "start", sideOffset = 4, className, ...props }: DropdownMenuContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner className="z-10 outline-hidden" align={align} sideOffset={sideOffset}>
        <Menu.Popup data-slot="dropdown-menu-content" className={cn("min-w-[10rem] rounded-(--dropdown-menu-content-radius) border border-line bg-surface py-2xs text-fg shadow-md outline-hidden transition-[opacity,translate] duration-fast ease-out data-starting-style:opacity-0 data-[side=top]:data-starting-style:translate-y-(--motion-offset-enter) data-[side=bottom]:data-starting-style:-translate-y-(--motion-offset-enter) data-[side=left]:data-starting-style:translate-x-(--motion-offset-enter) data-[side=right]:data-starting-style:-translate-x-(--motion-offset-enter) data-ending-style:opacity-0 data-ending-style:duration-instant data-instant:transition-none", className)} {...props} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export interface DropdownMenuItemProps extends Omit<React.ComponentProps<typeof Menu.Item>, "className"> {
  variant?: "default" | "danger";
  className?: string;
}

export function DropdownMenuItem({ variant = "default", className, ...props }: DropdownMenuItemProps) {
  return <Menu.Item data-slot="dropdown-menu-item" className={cn("flex cursor-default items-center gap-xs px-(--dropdown-menu-item-padding-x) py-xs text-body-sm outline-hidden select-none data-highlighted:bg-surface-muted data-disabled:text-fg-disabled", variant === "danger" && "text-danger-fg", className)} {...props} />;
}

export function DropdownMenuSeparator({ className }: { className?: string }) {
  return <Menu.Separator className={cn("mx-2xs my-2xs h-px bg-line", className)} />;
}
