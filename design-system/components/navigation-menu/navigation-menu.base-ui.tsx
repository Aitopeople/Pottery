import * as React from "react";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function NavigationMenu({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return (
    <Base.Root data-slot="navigation-menu" className={className} {...props}>
      <Base.List className="cn-list">{children}</Base.List>
      <Base.Portal>
        <Base.Positioner className="cn-positioner" sideOffset={6}>
          <Base.Popup className="cn-popup">
            <Base.Viewport className="cn-viewport" />
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

export const NavigationMenuItem = Base.Item;

export function NavigationMenuTrigger({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return (
    <Base.Trigger className={cn("cn-trigger", className)} {...props}>
      {children}
      <Base.Icon className="text-fg-subtle">▾</Base.Icon>
    </Base.Trigger>
  );
}

export function NavigationMenuContent({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Content>>) {
  return <Base.Content className={cn("cn-content", className)} {...props} />;
}

export function NavigationMenuLink({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Link>>) {
  return <Base.Link className={cn("cn-link", className)} {...props} />;
}
