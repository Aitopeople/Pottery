import * as React from "react";
import { Tabs as Base } from "@base-ui/react/tabs";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

/** `orientation="vertical"` puts the tab list on the left of the panels, with the indicator on its right edge. */
export function Tabs({ className, size = "md", variant = "line", ...props }: WithClass<React.ComponentProps<typeof Base.Root>> & {
  size?: "sm" | "md" | "lg";
  variant?: "line" | "pill";
}) {
  return <Base.Root data-slot="tabs" data-size={size} data-variant={variant} className={cn("cn-root", className)} {...props} />;
}

export function TabsList({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.List>>) {
  return (
    <Base.List data-slot="tabs-list" className={cn("cn-list", className)} {...props}>
      {children}
      <Base.Indicator className="cn-indicator" />
    </Base.List>
  );
}

export function TabsTab({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Tab>>) {
  return <Base.Tab className={cn("cn-tab", className)} {...props} />;
}

export function TabsPanel({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>>) {
  return <Base.Panel className={cn("cn-panel", className)} {...props} />;
}
