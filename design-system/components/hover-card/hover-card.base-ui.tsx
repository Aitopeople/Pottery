import * as React from "react";
import { PreviewCard as Base } from "@base-ui/react/preview-card";
import { cn } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const HoverCard = Base.Root;

export function HoverCardTrigger({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return <Base.Trigger className={cn("cn-trigger", className)} {...props} />;
}

export function HoverCardContent({ className, sideOffset = 6, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>> & { sideOffset?: number }) {
  return (
    <RegionPortal of={Base.Portal}>
      <Base.Positioner className="cn-positioner" sideOffset={sideOffset}>
        <Base.Popup data-slot="hover-card" className={cn("cn-popup", className)} {...props} />
      </Base.Positioner>
    </RegionPortal>
  );
}
