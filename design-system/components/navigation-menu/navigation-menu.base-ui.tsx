import { ChevronDown } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { cn } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function NavigationMenu({ className, children, portalContainer, positionerProps, classNames, ...props }: WithClass<React.ComponentProps<typeof Base.Root>> & {
  portalContainer?: React.ComponentProps<typeof Base.Portal>["container"];
  positionerProps?: Omit<React.ComponentProps<typeof Base.Positioner>, "children" | "className">;
  classNames?: Partial<Record<"list" | "positioner" | "popup" | "viewport", string>>;
}) {
  return (
    <Base.Root data-slot="navigation-menu" className={className} {...props}>
      <Base.List className={cn("cn-list", classNames?.list)}>{children}</Base.List>
      <RegionPortal of={Base.Portal} container={portalContainer}>
        <Base.Positioner className={cn("cn-positioner", classNames?.positioner)} sideOffset={6} {...positionerProps}>
          <Base.Popup className={cn("cn-popup", classNames?.popup)}>
            <Base.Viewport className={cn("cn-viewport", classNames?.viewport)} />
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
        <PotteryIcon name="down" glyph={ChevronDown} size="sm" />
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
