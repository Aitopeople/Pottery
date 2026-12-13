import * as React from "react";
import { Popover as Base } from "@base-ui/react/popover";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Popover = Base.Root;
export const PopoverTrigger = Base.Trigger;
export const PopoverClose = Base.Close;

export function PopoverContent({
  className,
  align = "center",
  sideOffset = 6,
  fit = false,
  ...props
}: WithClass<React.ComponentProps<typeof Base.Popup>> & {
  align?: "start" | "center" | "end";
  sideOffset?: number;
  /** Size to the content with compact padding (a calendar, a menu of swatches) instead of the 18rem panel. */
  fit?: boolean;
}) {
  return (
    <Base.Portal>
      <Base.Positioner className="z-10 outline-hidden" align={align} sideOffset={sideOffset}>
        <Base.Popup data-slot="popover" className={cn("max-w-(--available-width) max-h-(--available-height) overflow-auto overscroll-contain wrap-anywhere origin-[var(--transform-origin)] rounded-md border border-line bg-surface text-fg shadow-md outline-hidden transition-[opacity,scale,translate] duration-fast ease-out data-starting-style:scale-(--motion-scale-enter) data-starting-style:opacity-0 data-[side=top]:data-starting-style:translate-y-(--motion-offset-enter) data-[side=bottom]:data-starting-style:-translate-y-(--motion-offset-enter) data-[side=left]:data-starting-style:translate-x-(--motion-offset-enter) data-[side=right]:data-starting-style:-translate-x-(--motion-offset-enter) data-ending-style:scale-(--motion-scale-enter) data-ending-style:opacity-0 data-ending-style:duration-instant data-instant:transition-none", fit ? "w-auto p-sm" : "w-[18rem] p-md", className)} {...props} />
      </Base.Positioner>
    </Base.Portal>
  );
}

export function PopoverTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("text-body-md font-semibold", className)} {...props} />;
}

export function PopoverDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("mt-2xs text-body-sm text-fg-subtle", className)} {...props} />;
}
