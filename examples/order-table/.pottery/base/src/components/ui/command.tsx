import * as React from "react";
import { Command as Cmdk } from "cmdk";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function Command({ className, ...props }: React.ComponentProps<typeof Cmdk>) {
  return <Cmdk data-slot="command" className={cn("flex w-full flex-col overflow-hidden rounded-lg border border-line bg-surface text-fg", className)} {...props} />;
}

export function CommandInput({ className, ...props }: React.ComponentProps<typeof Cmdk.Input>) {
  return <Cmdk.Input className={cn("h-control-lg w-full border-b border-line bg-transparent px-md text-body-sm outline-hidden placeholder:text-fg-subtle", className)} {...props} />;
}

export function CommandList({ className, ...props }: React.ComponentProps<typeof Cmdk.List>) {
  return <Cmdk.List className={cn("max-h-[18rem] overflow-y-auto p-2xs", className)} {...props} />;
}

export function CommandEmpty({ className, ...props }: React.ComponentProps<typeof Cmdk.Empty>) {
  return <Cmdk.Empty className={cn("px-sm py-md text-center text-body-sm text-fg-subtle", className)} {...props} />;
}

export function CommandGroup({ className, ...props }: React.ComponentProps<typeof Cmdk.Group>) {
  return <Cmdk.Group className={cn("[&_[cmdk-group-heading]]:px-sm [&_[cmdk-group-heading]]:py-2xs [&_[cmdk-group-heading]]:text-label-sm [&_[cmdk-group-heading]]:text-fg-subtle", className)} {...props} />;
}

export function CommandItem({ className, ...props }: React.ComponentProps<typeof Cmdk.Item>) {
  return <Cmdk.Item className={cn("flex cursor-default items-center gap-xs rounded-md px-sm py-xs text-body-sm outline-hidden select-none data-[selected=true]:bg-surface-muted data-[disabled=true]:text-fg-disabled", className)} {...props} />;
}

export function CommandSeparator({ className, ...props }: React.ComponentProps<typeof Cmdk.Separator>) {
  return <Cmdk.Separator className={cn("my-2xs h-px bg-line", className)} {...props} />;
}

export function CommandDialog({ open, onOpenChange, children }: { open: boolean; onOpenChange: (open: boolean) => void; children: React.ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0">
        <Command>{children}</Command>
      </DialogContent>
    </Dialog>
  );
}
