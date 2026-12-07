import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { Menubar as Base } from "@base-ui/react/menubar";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Menubar({ className, ...props }: WithClass<React.ComponentProps<typeof Base>>) {
  return <Base data-slot="menubar" className={cn("cn-root", className)} {...props} />;
}

export const MenubarMenu = Menu.Root;

export function MenubarTrigger({ className, ...props }: WithClass<React.ComponentProps<typeof Menu.Trigger>>) {
  return <Menu.Trigger className={cn("cn-trigger", className)} {...props} />;
}

export function MenubarContent({ className, ...props }: WithClass<React.ComponentProps<typeof Menu.Popup>>) {
  return (
    <Menu.Portal>
      <Menu.Positioner className="cn-positioner" sideOffset={4} align="start">
        <Menu.Popup className={cn("cn-popup", className)} {...props} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function MenubarItem({ className, ...props }: WithClass<React.ComponentProps<typeof Menu.Item>>) {
  return <Menu.Item className={cn("cn-item", className)} {...props} />;
}

export function MenubarSeparator({ className }: { className?: string }) {
  return <Menu.Separator className={cn("cn-separator", className)} />;
}
