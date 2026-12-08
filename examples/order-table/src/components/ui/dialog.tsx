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
      <Base.Backdrop className="fixed inset-0 bg-overlay transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <Base.Viewport className="fixed inset-0 flex items-center justify-center p-md">
        <Base.Popup data-slot="dialog" className={cn("w-full max-w-[32rem] rounded-lg bg-surface text-fg shadow-lg outline-hidden transition-[scale,opacity] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0", !flush && "p-lg", className)} {...props}>
          {children}
        </Base.Popup>
      </Base.Viewport>
    </Base.Portal>
  );
}

export function DialogTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("text-heading-sm font-semibold", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("mt-xs text-body-sm text-fg-subtle", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mt-lg flex justify-end gap-sm", className)} {...props} />;
}
