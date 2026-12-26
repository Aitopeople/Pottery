import * as React from "react";
import { ScrollArea as Base } from "@base-ui/react/scroll-area";
import { cn } from "@/lib/utils";

export interface ScrollAreaProps {
  className?: string;
  children: React.ReactNode;
  /** Name an independent viewport only when the page needs a distinct scroll region. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

export function ScrollArea({ className, children, "aria-label": label, "aria-labelledby": title }: ScrollAreaProps) {
  const heading = title?.trim() || undefined;
  const name = heading ? undefined : label?.trim() || undefined;
  return (
    <Base.Root data-slot="scroll-area" className={cn("cn-root", className)}>
      <Base.Viewport data-slot="scroll-area-viewport" className="cn-viewport"
        role={name || heading ? "region" : undefined} aria-label={name} aria-labelledby={heading}>
        <Base.Content>{children}</Base.Content>
      </Base.Viewport>
      <Base.Scrollbar className="cn-scrollbar">
        <Base.Thumb className="cn-thumb" />
      </Base.Scrollbar>
      <Base.Scrollbar orientation="horizontal" className="cn-scrollbar">
        <Base.Thumb className="cn-thumb" />
      </Base.Scrollbar>
      <Base.Corner />
    </Base.Root>
  );
}
