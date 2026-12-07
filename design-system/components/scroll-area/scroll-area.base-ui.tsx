import * as React from "react";
import { ScrollArea as Base } from "@base-ui/react/scroll-area";
import { cn } from "@/lib/utils";

export function ScrollArea({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <Base.Root data-slot="scroll-area" className={cn("cn-root", className)}>
      <Base.Viewport className="cn-viewport">
        <Base.Content>{children}</Base.Content>
      </Base.Viewport>
      <Base.Scrollbar className="cn-scrollbar">
        <Base.Thumb className="cn-thumb" />
      </Base.Scrollbar>
    </Base.Root>
  );
}
