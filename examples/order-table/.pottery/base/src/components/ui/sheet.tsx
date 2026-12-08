import * as React from "react";
import { Dialog as Base } from "@base-ui/react/dialog";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Sheet = Base.Root;
export const SheetTrigger = Base.Trigger;
export const SheetClose = Base.Close;

export function SheetContent({ side = "right", className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>> & { side?: "left" | "right" }) {
  return (
    <Base.Portal>
      <Base.Backdrop className="fixed inset-0 bg-overlay transition-opacity duration-slow ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-normal" />
      <Base.Popup data-slot="sheet" className={cn("fixed inset-y-0 flex h-full w-full max-w-[26rem] flex-col bg-surface p-lg text-fg shadow-lg outline-hidden transition-[translate,opacity] duration-slow ease-out data-starting-style:opacity-(--motion-slide) data-ending-style:opacity-(--motion-slide) data-ending-style:duration-normal", side === "left" ? "left-0 data-starting-style:-translate-x-[calc(100%*var(--motion-slide))] data-ending-style:-translate-x-[calc(100%*var(--motion-slide))]" : "right-0 data-starting-style:translate-x-[calc(100%*var(--motion-slide))] data-ending-style:translate-x-[calc(100%*var(--motion-slide))]", className)} {...props}>
        {children}
      </Base.Popup>
    </Base.Portal>
  );
}

export function SheetTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("text-heading-sm font-semibold", className)} {...props} />;
}

export function SheetDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("mt-xs text-body-sm text-fg-subtle", className)} {...props} />;
}

export function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mt-auto flex justify-end gap-sm pt-lg", className)} {...props} />;
}
