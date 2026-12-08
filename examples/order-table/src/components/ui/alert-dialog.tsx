import * as React from "react";
import { AlertDialog as Base } from "@base-ui/react/alert-dialog";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const AlertDialog = Base.Root;
export const AlertDialogTrigger = Base.Trigger;
export const AlertDialogClose = Base.Close;

export function AlertDialogContent({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>>) {
  return (
    <Base.Portal>
      <Base.Backdrop className="fixed inset-0 bg-overlay transition-opacity duration-slow ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-normal" />
      <Base.Viewport className="fixed inset-0 flex items-center justify-center p-md">
        <Base.Popup data-slot="alert-dialog" className={cn("w-full max-w-[32rem] rounded-lg bg-surface p-lg text-fg shadow-lg outline-hidden transition-[opacity,scale] duration-slow ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-normal data-starting-style:scale-(--motion-scale-enter) data-ending-style:scale-(--motion-scale-enter)", className)} {...props}>
          {children}
        </Base.Popup>
      </Base.Viewport>
    </Base.Portal>
  );
}

export function AlertDialogTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("text-heading-sm font-semibold", className)} {...props} />;
}

export function AlertDialogDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("mt-xs text-body-sm text-fg-subtle", className)} {...props} />;
}

export function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mt-lg flex justify-end gap-sm", className)} {...props} />;
}
