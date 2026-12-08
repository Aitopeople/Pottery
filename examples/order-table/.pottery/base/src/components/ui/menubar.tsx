import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { Menubar as Base } from "@base-ui/react/menubar";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Menubar({ className, ...props }: WithClass<React.ComponentProps<typeof Base>>) {
  return <Base data-slot="menubar" className={cn("flex items-center gap-3xs rounded-md border border-line bg-surface p-3xs", className)} {...props} />;
}

export const MenubarMenu = Menu.Root;

export function MenubarTrigger({ className, ...props }: WithClass<React.ComponentProps<typeof Menu.Trigger>>) {
  return <Menu.Trigger className={cn("rounded-sm px-sm py-2xs text-body-sm text-fg outline-hidden hover:bg-surface-muted data-popup-open:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", className)} {...props} />;
}

export function MenubarContent({ className, ...props }: WithClass<React.ComponentProps<typeof Menu.Popup>>) {
  return (
    <Menu.Portal>
      <Menu.Positioner className="z-10 outline-hidden" sideOffset={4} align="start">
        <Menu.Popup className={cn("min-w-[10rem] py-2xs rounded-md border border-line bg-surface text-fg shadow-md outline-hidden transition-[opacity,translate] duration-fast ease-out data-starting-style:opacity-0 data-[side=top]:data-starting-style:translate-y-(--motion-offset-enter) data-[side=bottom]:data-starting-style:-translate-y-(--motion-offset-enter) data-[side=left]:data-starting-style:translate-x-(--motion-offset-enter) data-[side=right]:data-starting-style:-translate-x-(--motion-offset-enter) data-ending-style:opacity-0 data-ending-style:duration-instant data-instant:transition-none", className)} {...props} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function MenubarItem({ className, ...props }: WithClass<React.ComponentProps<typeof Menu.Item>>) {
  return <Menu.Item className={cn("flex cursor-default items-center gap-xs px-sm py-xs text-body-sm outline-hidden select-none data-highlighted:bg-surface-muted data-disabled:text-fg-disabled", className)} {...props} />;
}

export function MenubarSeparator({ className }: { className?: string }) {
  return <Menu.Separator className={cn("mx-2xs my-2xs h-px bg-line", className)} />;
}
