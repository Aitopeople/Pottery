import * as React from "react";
import { Drawer as Base } from "@base-ui/react/drawer";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Drawer = Base.Root;
export const DrawerTrigger = Base.Trigger;
export const DrawerClose = Base.Close;

export function DrawerContent({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>>) {
  return (
    <Base.Portal>
      <Base.Backdrop className="fixed inset-0 bg-overlay transition-opacity duration-slow ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-normal" />
      <Base.Viewport className="fixed inset-0 flex items-end justify-center">
        <Base.Popup data-slot="drawer" className={cn("w-full max-w-[40rem] rounded-t-xl bg-surface px-lg pt-sm pb-xl text-fg shadow-lg outline-hidden [transform:translateY(var(--drawer-swipe-movement-y))] transition-[transform,opacity] duration-slow ease-out data-starting-style:[transform:translateY(calc(100%*var(--motion-slide)))] data-ending-style:[transform:translateY(calc(var(--drawer-swipe-movement-y)*(1_-_var(--motion-slide))_+_100%*var(--motion-slide)))] data-starting-style:opacity-(--motion-slide) data-ending-style:opacity-(--motion-slide) data-ending-style:duration-normal", className)} {...props}>
          <div className="mx-auto mb-md h-[0.3rem] w-[2.5rem] rounded-max bg-line-strong" aria-hidden />
          {children}
        </Base.Popup>
      </Base.Viewport>
    </Base.Portal>
  );
}

export function DrawerTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("text-heading-sm font-semibold", className)} {...props} />;
}

export function DrawerDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("mt-xs text-body-sm text-fg-subtle", className)} {...props} />;
}
