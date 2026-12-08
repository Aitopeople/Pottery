import * as React from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { cn } from "@/lib/utils";

export function ResizablePanelGroup({ className, ...props }: React.ComponentProps<typeof Group>) {
  return <Group data-slot="resizable" className={cn("flex size-full", className)} {...props} />;
}

export const ResizablePanel = Panel;

export function ResizableHandle({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      className={cn(
        // The line is 1px; the invisible ::after widens the grab area to about 24px (WCAG 2.5.8 target size).
        // A horizontal group has a vertical separator, and a vertical group a horizontal one.
        "relative flex shrink-0 items-center justify-center bg-line outline-hidden after:absolute",
        "aria-[orientation=vertical]:w-px aria-[orientation=vertical]:after:inset-y-0 aria-[orientation=vertical]:after:-inset-x-sm",
        "aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:-inset-y-sm",
        "data-[separator=active]:bg-focus focus-visible:bg-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-disabled:cursor-default aria-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
