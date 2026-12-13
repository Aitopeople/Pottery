import * as React from "react";
import { PreviewCard as Base } from "@base-ui/react/preview-card";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const HoverCard = Base.Root;

export function HoverCardTrigger({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return <Base.Trigger className={cn("text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", className)} {...props} />;
}

export function HoverCardContent({ className, sideOffset = 6, ...props }: WithClass<React.ComponentProps<typeof Base.Popup>> & { sideOffset?: number }) {
  return (
    <Base.Portal>
      <Base.Positioner className="z-10 outline-hidden" sideOffset={sideOffset}>
        <Base.Popup data-slot="hover-card" className={cn("w-[18rem] max-w-(--available-width) max-h-(--available-height) overflow-auto overscroll-contain wrap-anywhere p-md origin-[var(--transform-origin)] rounded-md border border-line bg-surface text-fg shadow-md outline-hidden transition-[opacity,scale,translate] duration-fast ease-out data-starting-style:scale-(--motion-scale-enter) data-starting-style:opacity-0 data-[side=top]:data-starting-style:translate-y-(--motion-offset-enter) data-[side=bottom]:data-starting-style:-translate-y-(--motion-offset-enter) data-[side=left]:data-starting-style:translate-x-(--motion-offset-enter) data-[side=right]:data-starting-style:-translate-x-(--motion-offset-enter) data-ending-style:scale-(--motion-scale-enter) data-ending-style:opacity-0 data-ending-style:duration-instant", className)} {...props} />
      </Base.Positioner>
    </Base.Portal>
  );
}
