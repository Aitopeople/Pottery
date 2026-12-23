import * as React from "react";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { cn } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function NavigationMenu({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return (
    <Base.Root data-slot="navigation-menu" className={className} {...props}>
      <Base.List className="cn-list">{children}</Base.List>
      <RegionPortal of={Base.Portal}>
        <Base.Positioner className="cn-positioner" sideOffset={6}>
          <Base.Popup className="cn-popup">
            <Base.Viewport className="cn-viewport" />
          </Base.Popup>
        </Base.Positioner>
      </RegionPortal>
    </Base.Root>
  );
}

export const NavigationMenuItem = Base.Item;

export function NavigationMenuTrigger({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return (
    <Base.Trigger className={cn("cn-trigger", className)} {...props}>
      {children}
      <Base.Icon className="flex text-fg-subtle">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m3 4.5 3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Base.Icon>
    </Base.Trigger>
  );
}

export function NavigationMenuContent({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Content>>) {
  return <Base.Content className={cn("cn-content", className)} {...props} />;
}

export function NavigationMenuLink({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Link>>) {
  return <Base.Link className={cn("cn-link", className)} {...props} />;
}
