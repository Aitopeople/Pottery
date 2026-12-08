import * as React from "react";
import { Dialog as Base } from "@base-ui/react/dialog";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Dialog = Base.Root;
export const DialogTrigger = Base.Trigger;
export const DialogClose = Base.Close;

export function DialogContent({
  className,
  children,
  flush = false,
  ...props
}: WithClass<React.ComponentProps<typeof Base.Popup>> & {
  /** No padding: the content runs to the dialog's edges (a command palette, an image). */
  flush?: boolean;
}) {
  return (
    <Base.Portal>
      <Base.Backdrop className="cn-backdrop" />
      <Base.Viewport className="cn-viewport">
        <Base.Popup data-slot="dialog" className={cn("cn-popup", !flush && "cn-padding-default", className)} {...props}>
          {children}
        </Base.Popup>
      </Base.Viewport>
    </Base.Portal>
  );
}

export function DialogTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("cn-title", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("cn-description", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("cn-footer", className)} {...props} />;
}
