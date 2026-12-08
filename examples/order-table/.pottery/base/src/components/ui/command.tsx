import * as React from "react";
import { Command as Cmdk, useCommandState } from "cmdk";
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

/**
 * Not cmdk's Empty: its role="presentation" leaves text directly in the listbox, which a listbox may
 * not contain (axe aria-required-children). A disabled option keeps the message inside the list and
 * reachable by screen readers; cmdk navigates `[cmdk-item]` only, so it is never highlighted.
 */
export function CommandEmpty({ className, ...props }: React.ComponentProps<"div">) {
  const empty = useCommandState((state) => state.filtered.count === 0);
  if (!empty) return null;
  return <div cmdk-empty="" role="option" aria-disabled="true" aria-selected="false" className={cn("px-sm py-md text-center text-body-sm text-fg-subtle", className)} {...props} />;
}

export function CommandGroup({ className, ...props }: React.ComponentProps<typeof Cmdk.Group>) {
  return <Cmdk.Group className={cn("[&_[cmdk-group-heading]]:px-sm [&_[cmdk-group-heading]]:py-2xs [&_[cmdk-group-heading]]:text-label-sm [&_[cmdk-group-heading]]:text-fg-subtle", className)} {...props} />;
}

export function CommandItem({ className, ...props }: React.ComponentProps<typeof Cmdk.Item>) {
  return <Cmdk.Item className={cn("flex cursor-default items-center gap-xs rounded-md px-sm py-xs text-body-sm outline-hidden select-none data-[selected=true]:bg-surface-muted data-[disabled=true]:text-fg-disabled", className)} {...props} />;
}

/**
 * Not cmdk's Separator: it renders role="separator", which a listbox may not contain (axe
 * aria-required-children). This is the same line, decorative and hidden while a search is typed.
 */
export function CommandSeparator({ className, alwaysRender, ...props }: React.ComponentProps<"div"> & { alwaysRender?: boolean }) {
  const searching = useCommandState((state) => state.search !== "");
  if (searching && !alwaysRender) return null;
  return <div cmdk-separator="" aria-hidden className={cn("my-2xs h-px bg-line", className)} {...props} />;
}

export function CommandDialog({ open, onOpenChange, label, children }: { open: boolean; onOpenChange: (open: boolean) => void; /** Accessible name of the dialog and its search input. */ label?: string; children: React.ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0" aria-label={label}>
        <Command label={label}>{children}</Command>
      </DialogContent>
    </Dialog>
  );
}
