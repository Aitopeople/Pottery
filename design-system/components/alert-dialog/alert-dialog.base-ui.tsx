import * as React from "react";
import { AlertDialog as Base } from "@base-ui/react/alert-dialog";
import { cn, revealPanelFocus } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const AlertDialog = Base.Root;
export const AlertDialogTrigger = Base.Trigger;
export const AlertDialogClose = Base.Close;

export function AlertDialogContent({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>>) {
  return (
    <RegionPortal of={Base.Portal}>
      <Base.Backdrop className="cn-backdrop" />
      <Base.Viewport className="cn-viewport">
        <Base.Popup data-slot="alert-dialog" className={cn("cn-popup", className)} {...props}>
          <div data-slot="alert-dialog-scroll" className="cn-scroll" onFocusCapture={revealPanelFocus}>{children}</div>
        </Base.Popup>
      </Base.Viewport>
    </RegionPortal>
  );
}

export function AlertDialogTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title data-dialog-edge="top" className={cn("cn-title", className)} {...props} />;
}

export function AlertDialogDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("cn-description", className)} {...props} />;
}

export function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-dialog-edge="bottom" className={cn("cn-footer", className)} {...props} />;
}
