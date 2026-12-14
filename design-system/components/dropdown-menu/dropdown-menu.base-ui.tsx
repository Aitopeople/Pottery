import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";

export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;

// Base UI 1.9 redirects Tab synchronously at three pairs of temporary stops.
// Keep those handlers and the separate VoiceOver stops. A tabbable stop cannot
// also be aria-hidden. Scope the work to this popup, its trigger and its portal owner.
function exposeTabStops(positioner: HTMLElement | null) {
  if (!positioner) return;
  const doc = positioner.ownerDocument;
  const popup = positioner.querySelector(':scope > [role="menu"]');
  const trigger = doc.getElementById(popup?.getAttribute("aria-labelledby") ?? "");
  const portalId = positioner.parentElement?.id;
  const update = () => {
    const owner = portalId && Array.from(doc.querySelectorAll("span[aria-owns]"))
      .find(el => el.getAttribute("aria-owns") === portalId);
    for (const anchor of [popup, trigger, owner]) {
      if (!anchor) continue;
      for (const stop of [anchor.previousElementSibling, anchor.nextElementSibling]) {
        if (stop?.matches('[data-base-ui-focus-guard][tabindex="0"][aria-hidden="true"]')) stop.setAttribute("aria-hidden", "false");
      }
    }
  };
  update();
  const observer = new MutationObserver(update);
  observer.observe(positioner, { childList: true });
  // The portal owner and its guards are inserted after the popup mounts.
  if (trigger?.parentElement) observer.observe(trigger.parentElement, { childList: true });
  return () => observer.disconnect();
}

export interface DropdownMenuContentProps extends Omit<React.ComponentProps<typeof Menu.Popup>, "className"> {
  align?: "start" | "center" | "end";
  sideOffset?: number;
  className?: string;
}

export function DropdownMenuContent({ align = "start", sideOffset = 4, className, ...props }: DropdownMenuContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner ref={exposeTabStops} className="cn-positioner" align={align} sideOffset={sideOffset}>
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
