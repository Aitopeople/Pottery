import * as React from "react";
import { Drawer as Base } from "@base-ui/react/drawer";
import { cn, revealPanelFocus } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Drawer = Base.Root;
export const DrawerTrigger = Base.Trigger;
export const DrawerClose = Base.Close;

export function DrawerContent({ portalContainer, classNames, className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>> & {
  portalContainer?: React.ComponentProps<typeof Base.Portal>["container"];
  classNames?: Partial<Record<"backdrop" | "viewport" | "popup" | "handle", string>>;
}) {
  return (
    <RegionPortal of={Base.Portal} container={portalContainer}>
      <Base.Backdrop className={cn("cn-backdrop", classNames?.backdrop)} />
      <Base.Viewport className={cn("cn-viewport", classNames?.viewport)}>
        <Base.Popup data-slot="drawer" className={cn("cn-popup", classNames?.popup, className)} {...props}
          onFocusCapture={event => {
            revealPanelFocus(event);
            props.onFocusCapture?.(event);
          }}>
          <div className={cn("cn-handle", classNames?.handle)} aria-hidden />
          {children}
        </Base.Popup>
      </Base.Viewport>
    </RegionPortal>
  );
}

export function DrawerTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("cn-title", className)} {...props} />;
}

export function DrawerDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("cn-description", className)} {...props} />;
}
