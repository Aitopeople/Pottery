import * as React from "react";
import { Dialog as Base } from "@base-ui/react/dialog";
import { cn, revealPanelFocus } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Dialog = Base.Root;
export const DialogTrigger = Base.Trigger;
export const DialogClose = Base.Close;

export function DialogContent({
  className,
  classNames,
  portalContainer,
  children,
  size = "md",
  flush = false,
  still = false,
  ...props
}: WithClass<React.ComponentProps<typeof Base.Popup>> & {
  portalContainer?: React.ComponentProps<typeof Base.Portal>["container"];
  /** No padding: the content runs to the dialog's edges (a command palette, an image). */
  classNames?: Partial<Record<"backdrop" | "viewport" | "popup" | "scroll", string>>;
  flush?: boolean;
  size?: "sm" | "md" | "lg";
  /** Fade without scaling: for a dialog opened many times a day from the keyboard (a command palette). */
  still?: boolean;
}) {
  return (
    <RegionPortal of={Base.Portal} container={portalContainer}>
      <Base.Backdrop className={cn("cn-backdrop", classNames?.backdrop)} />
      <Base.Viewport className={cn("cn-viewport", classNames?.viewport)}>
        {/* The token selector belongs to the popup. Compositions put their own slot on the content. */}
        <Base.Popup {...props} data-slot="dialog" data-size={size} className={cn("cn-popup", flush ? "cn-flush" : "cn-padding-default", !still && "cn-scale", classNames?.popup, className)}
          onFocusCapture={flush ? event => {
            revealPanelFocus(event);
            props.onFocusCapture?.(event);
          } : props.onFocusCapture}>
          {flush ? children : <div data-slot="dialog-scroll" className={cn("cn-scroll", classNames?.scroll)} onFocusCapture={revealPanelFocus}>{children}</div>}
        </Base.Popup>
      </Base.Viewport>
    </RegionPortal>
  );
}

export function DialogTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title data-dialog-edge="top" className={cn("cn-title", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("cn-description", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-dialog-edge="bottom" className={cn("cn-footer", className)} {...props} />;
}
