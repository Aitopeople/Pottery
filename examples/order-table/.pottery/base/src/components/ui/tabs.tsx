import * as React from "react";
import { Tabs as Base } from "@base-ui/react/tabs";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

/** `orientation="vertical"` puts the tab list on the left of the panels, with the indicator on its right edge. */
export function Tabs({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return <Base.Root className={cn("min-w-0 data-[orientation=vertical]:flex data-[orientation=vertical]:gap-lg", className)} {...props} />;
}

export function TabsList({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.List>>) {
  return (
    <Base.List data-slot="tabs-list" className={cn("relative flex min-w-0 data-[orientation=vertical]:max-w-1/2 gap-md border-b border-line data-[orientation=vertical]:flex-col data-[orientation=vertical]:gap-2xs data-[orientation=vertical]:border-b-0 data-[orientation=vertical]:border-r", className)} {...props}>
      {children}
      <Base.Indicator className="absolute -bottom-px left-(--active-tab-left) h-[2px] w-(--active-tab-width) bg-fg transition-[left,top,width,height] duration-normal ease-in-out data-[orientation=vertical]:bottom-auto data-[orientation=vertical]:left-auto data-[orientation=vertical]:-right-px data-[orientation=vertical]:top-(--active-tab-top) data-[orientation=vertical]:h-(--active-tab-height) data-[orientation=vertical]:w-[2px]" />
    </Base.List>
  );
}

export function TabsTab({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Tab>>) {
  return <Base.Tab className={cn("relative min-w-0 wrap-anywhere py-sm text-body-sm font-medium text-fg-subtle outline-hidden hover:text-fg data-selected:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-disabled:opacity-50 data-[orientation=vertical]:py-xs data-[orientation=vertical]:pr-md data-[orientation=vertical]:text-left", className)} {...props} />;
}

export function TabsPanel({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>>) {
  return <Base.Panel className={cn("pt-md wrap-anywhere text-body-sm outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[orientation=vertical]:pt-0 data-[orientation=vertical]:min-w-0 data-[orientation=vertical]:flex-1", className)} {...props} />;
}
