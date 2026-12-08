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
  still = false,
  ...props
}: WithClass<React.ComponentProps<typeof Base.Popup>> & {
  /** No padding: the content runs to the dialog's edges (a command palette, an image). */
  flush?: boolean;
  /** Fade without scaling: for a dialog opened many times a day from the keyboard (a command palette). */
  still?: boolean;
}) {
  return (
    <Base.Portal>
      <Base.Backdrop className="fixed inset-0 bg-overlay transition-opacity duration-slow ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-normal" />
      <Base.Viewport className="fixed inset-0 flex items-center justify-center p-md">
        <Base.Popup data-slot="dialog" className={cn("w-full max-w-[32rem] rounded-lg bg-surface text-fg shadow-lg outline-hidden transition-[opacity,scale] duration-slow ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-normal", !flush && "p-lg", !still && "data-starting-style:scale-(--motion-scale-enter) data-ending-style:scale-(--motion-scale-enter)", className)} {...props}>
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
