import * as React from "react";
import { Dialog as Base } from "@base-ui/react/dialog";
import { cn, revealPanelFocus } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Sheet = Base.Root;
export const SheetTrigger = Base.Trigger;
export const SheetClose = Base.Close;

export function SheetContent({ side = "right", portalContainer, classNames, className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>> & {
  portalContainer?: React.ComponentProps<typeof Base.Portal>["container"];
  classNames?: Partial<Record<"backdrop" | "popup", string>>;
} & { side?: "left" | "right" }) {
  return (
    <RegionPortal of={Base.Portal} container={portalContainer}>
      <Base.Backdrop className={cn("cn-backdrop", classNames?.backdrop)} />
      <Base.Popup data-slot="sheet" className={cn("cn-popup", side === "left" ? "cn-left" : "cn-right", classNames?.popup, className)} {...props}
        onFocusCapture={event => {
          revealPanelFocus(event);
          props.onFocusCapture?.(event);
        }}>
        {children}
      </Base.Popup>
    </RegionPortal>
  );
}

export function SheetTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("cn-title", className)} {...props} />;
}

export function SheetDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("cn-description", className)} {...props} />;
}

export function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("cn-footer", className)} {...props} />;
}
