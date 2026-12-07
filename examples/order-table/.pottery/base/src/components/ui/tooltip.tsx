import * as React from "react";
import { Tooltip as Base } from "@base-ui/react/tooltip";

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  delay?: number;
}

export function Tooltip({ content, children, side = "top", delay = 300 }: TooltipProps) {
  return (
    <Base.Provider delay={delay}>
      <Base.Root>
        <Base.Trigger render={children} />
        <Base.Portal>
          <Base.Positioner className="z-20" side={side} sideOffset={6}>
            <Base.Popup data-slot="tooltip" className="rounded-sm bg-surface-inverse px-xs py-2xs text-label-sm text-fg-inverse shadow-sm transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0">
              {content}
            </Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.Root>
    </Base.Provider>
  );
}
