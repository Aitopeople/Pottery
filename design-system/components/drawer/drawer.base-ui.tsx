import * as React from "react";
import { Drawer as Base } from "@base-ui/react/drawer";
import { cn, revealPanelFocus } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Drawer = Base.Root;
export const DrawerTrigger = Base.Trigger;
export const DrawerClose = Base.Close;

export function DrawerContent({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>>) {
  return (
    <RegionPortal of={Base.Portal}>
      <Base.Backdrop className="cn-backdrop" />
      <Base.Viewport className="cn-viewport">
        <Base.Popup data-slot="drawer" className={cn("cn-popup", className)} {...props}
          onFocusCapture={event => {
            revealPanelFocus(event);
            props.onFocusCapture?.(event);
          }}>
          <div className="cn-handle" aria-hidden />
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
