import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { cn, exposePopupTabStops } from "@/lib/utils";

export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;

export interface DropdownMenuContentProps extends Omit<React.ComponentProps<typeof Menu.Popup>, "className"> {
  align?: "start" | "center" | "end";
  sideOffset?: number;
  className?: string;
}

// A pointer-opened popup can be visible one frame before Base UI moves
// focus. Land on the menu in that gap so an immediate End/Home reaches it.
// Leave keyboard highlighting, hover and any deliberate focus move alone.
function prepareMenu(positioner: HTMLDivElement | null) {
  const cleanup = exposePopupTabStops(positioner);
  if (!positioner) return;
  queueMicrotask(() => {
    if (!positioner.isConnected) return;
    const popup = positioner.querySelector<HTMLElement>(':scope > [role="menu"][data-open]');
    const trigger = positioner.ownerDocument.activeElement;
    if (popup && trigger?.id && trigger.id === popup.getAttribute("aria-labelledby")
      && trigger.matches('[aria-expanded="true"]:not(:focus-visible)')) {
      popup.focus({ preventScroll: true });
    }
  });
  return cleanup;
}

export function DropdownMenuContent({ align = "start", sideOffset = 4, className, ...props }: DropdownMenuContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner ref={prepareMenu} className="cn-positioner" align={align} sideOffset={sideOffset}>
        <Menu.Popup data-slot="dropdown-menu-content" className={cn("cn-popup", className)} {...props} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export interface DropdownMenuItemProps extends Omit<React.ComponentProps<typeof Menu.Item>, "className"> {
  variant?: "default" | "danger";
  className?: string;
}

export function DropdownMenuItem({ variant = "default", className, ...props }: DropdownMenuItemProps) {
  return <Menu.Item data-slot="dropdown-menu-item" className={cn("cn-item", variant === "danger" && "cn-item-danger", className)} {...props} />;
}

export function DropdownMenuSeparator({ className }: { className?: string }) {
  return <Menu.Separator className={cn("cn-separator", className)} />;
}
