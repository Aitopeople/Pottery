import { Check, Dot, ChevronRight } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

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
}

export function DropdownMenuContent({ align = "start", sideOffset = 4, className, ...props }: DropdownMenuContentProps) {
  return (
    <RegionPortal of={Menu.Portal}>
      <Menu.Positioner ref={prepareMenu} className="cn-positioner" align={align} sideOffset={sideOffset}>
        <Menu.Popup data-slot="dropdown-menu-content" className={cn("cn-popup", className)} {...props} />
      </Menu.Positioner>
    </RegionPortal>
  );
}

export interface DropdownMenuItemProps extends Omit<React.ComponentProps<typeof Menu.Item>, "className"> {
  variant?: "default" | "danger";
  className?: string;
}

export function DropdownMenuItem({ variant = "default", className, ...props }: DropdownMenuItemProps) {
  return <Menu.Item data-slot="dropdown-menu-item" className={cn("cn-item", variant === "danger" ? "cn-item-danger" : "cn-item-default", className)} {...props} />;
}

export function DropdownMenuSeparator({ className }: { className?: string }) {
  return <Menu.Separator className={cn("cn-separator", className)} />;
}

export interface DropdownMenuCheckboxItemProps extends Omit<React.ComponentProps<typeof Menu.CheckboxItem>, "className"> {
  className?: string;
}

/** An option that turns on and off. The menu stays open unless `closeOnClick` is set. */
export function DropdownMenuCheckboxItem({ className, children, ...props }: DropdownMenuCheckboxItemProps) {
  return (
    <Menu.CheckboxItem data-slot="dropdown-menu-item" className={cn("cn-item", "cn-item-default", className)} {...props}>
      <span className="cn-item-indicator">
        <Menu.CheckboxItemIndicator>
          <PotteryIcon name="check" glyph={Check} size="sm" />
        </Menu.CheckboxItemIndicator>
      </span>
      <span className="cn-item-text">{children}</span>
    </Menu.CheckboxItem>
  );
}

/** Radio items of which one is chosen. Name it with `aria-label`. */
export const DropdownMenuRadioGroup = Menu.RadioGroup;

export interface DropdownMenuRadioItemProps extends Omit<React.ComponentProps<typeof Menu.RadioItem>, "className"> {
  className?: string;
}

export function DropdownMenuRadioItem({ className, children, ...props }: DropdownMenuRadioItemProps) {
  return (
    <Menu.RadioItem data-slot="dropdown-menu-item" className={cn("cn-item", "cn-item-default", className)} {...props}>
      <span className="cn-item-indicator">
        <Menu.RadioItemIndicator>
          <PotteryIcon name="dot" glyph={Dot} size="sm" />
        </Menu.RadioItemIndicator>
      </span>
      <span className="cn-item-text">{children}</span>
    </Menu.RadioItem>
  );
}

/** Wraps a DropdownMenuSubTrigger and its DropdownMenuSubContent. */
export const DropdownMenuSub = Menu.SubmenuRoot;

export interface DropdownMenuSubTriggerProps extends Omit<React.ComponentProps<typeof Menu.SubmenuTrigger>, "className"> {
  className?: string;
}

export function DropdownMenuSubTrigger({ className, children, ...props }: DropdownMenuSubTriggerProps) {
  return (
    <Menu.SubmenuTrigger data-slot="dropdown-menu-item" className={cn("cn-item", "cn-item-default", "cn-item-open", className)} {...props}>
      {children}
      <PotteryIcon name="right" glyph={ChevronRight} size="sm" className="cn-submenu-icon" />
    </Menu.SubmenuTrigger>
  );
}

/** Opens beside its trigger, or on the other side when there is no room. */
export function DropdownMenuSubContent({ align = "start", sideOffset = 0, className, ...props }: DropdownMenuContentProps) {
  return (
    <RegionPortal of={Menu.Portal}>
      {/* Not prepareMenu: a submenu opened by hover leaves focus on its trigger. */}
      <Menu.Positioner className="cn-positioner" align={align} sideOffset={sideOffset}>
        <Menu.Popup data-slot="dropdown-menu-content" className={cn("cn-popup", className)} {...props} />
      </Menu.Positioner>
    </RegionPortal>
  );
}
