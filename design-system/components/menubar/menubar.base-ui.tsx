import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { Menubar as Base } from "@base-ui/react/menubar";
import { cn } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Menubar({ className, ...props }: WithClass<React.ComponentProps<typeof Base>>) {
  return <Base data-slot="menubar" className={cn("cn-root", className)} {...props} />;
}

export const MenubarMenu = Menu.Root;

export function MenubarTrigger({ className, ...props }: WithClass<React.ComponentProps<typeof Menu.Trigger>>) {
  return <Menu.Trigger className={cn("cn-trigger", className)} {...props} />;
}

export function MenubarContent({ className, onKeyDown, ...props }: WithClass<React.ComponentProps<typeof Menu.Popup>>) {
  return (
    <RegionPortal of={Menu.Portal}>
      <Menu.Positioner className="cn-positioner" sideOffset={4} align="start">
        <Menu.Popup
          className={cn("cn-popup", className)}
          {...props}
          onKeyDown={event => {
            onKeyDown?.(event);
            if (event.key !== "Tab" || !event.shiftKey || event.defaultPrevented || event.baseUIHandlerPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
            const popup = event.currentTarget;
            const trigger = popup.ownerDocument.getElementById(popup.getAttribute("aria-labelledby") ?? "");
            if (!trigger?.closest('[role="menubar"]')) return;
            // Base UI takes Tab out of the bar, but Shift+Tab stops at the trigger with the menu open.
            // Start from the trigger, so one press leaves the bar in this direction too.
            event.preventBaseUIHandler();
            trigger.focus({ preventScroll: true });
          }}
        />
      </Menu.Positioner>
    </RegionPortal>
  );
}

export function MenubarItem({ className, ...props }: WithClass<React.ComponentProps<typeof Menu.Item>>) {
  return <Menu.Item className={cn("cn-item", className)} {...props} />;
}

export function MenubarSeparator({ className }: { className?: string }) {
  return <Menu.Separator className={cn("cn-separator", className)} />;
}
