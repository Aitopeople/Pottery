import * as React from "react";
import { ScrollArea as Base } from "@base-ui/react/scroll-area";
import { cn } from "@/lib/utils";

export function ScrollArea({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <Base.Root data-slot="scroll-area" className={cn("relative overflow-hidden", className)}>
      <Base.Viewport className="size-full overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus">
        <Base.Content>{children}</Base.Content>
      </Base.Viewport>
      <Base.Scrollbar className="flex w-[0.5rem] justify-center rounded-max p-px opacity-0 transition-opacity data-hovering:opacity-100 data-scrolling:opacity-100">
        <Base.Thumb className="w-full rounded-max bg-line-strong" />
      </Base.Scrollbar>
    </Base.Root>
  );
}
