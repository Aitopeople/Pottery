import * as React from "react";
import { Tabs as Base } from "@base-ui/react/tabs";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Tabs = Base.Root;

export function TabsList({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.List>>) {
  return (
    <Base.List data-slot="tabs-list" className={cn("relative flex gap-md border-b border-line", className)} {...props}>
      {children}
      <Base.Indicator className="absolute -bottom-px left-(--active-tab-left) h-[2px] w-(--active-tab-width) bg-fg transition-all" />
    </Base.List>
  );
}

export function TabsTab({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Tab>>) {
  return <Base.Tab className={cn("relative py-sm text-body-sm font-medium text-fg-subtle outline-hidden hover:text-fg data-selected:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-disabled:opacity-50", className)} {...props} />;
}

export function TabsPanel({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>>) {
  return <Base.Panel className={cn("pt-md text-body-sm outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", className)} {...props} />;
}
