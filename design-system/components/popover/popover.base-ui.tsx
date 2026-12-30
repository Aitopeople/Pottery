import * as React from "react";
import { Popover as Base } from "@base-ui/react/popover";
import { cn, revealPanelFocus } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Popover = Base.Root;
export const PopoverTrigger = Base.Trigger;
export const PopoverClose = Base.Close;

export function PopoverContent({
  className,
  align = "center",
  portalContainer,
  positionerProps,
  sideOffset = 6,
  fit = false,
  ...props
}: WithClass<React.ComponentProps<typeof Base.Popup>> & {
  portalContainer?: React.ComponentProps<typeof Base.Portal>["container"];
  positionerProps?: Omit<React.ComponentProps<typeof Base.Positioner>, "children" | "align" | "sideOffset">;
  align?: "start" | "center" | "end";
  sideOffset?: number;
  /** Size to the content with compact padding (a calendar, a menu of swatches) instead of the 18rem panel. */
  fit?: boolean;
}) {
  return (
    <RegionPortal of={Base.Portal} container={portalContainer}>
      <Base.Positioner className="cn-positioner" {...positionerProps} align={align} sideOffset={sideOffset}>
        {/* Let Base UI manage Tab for text-only popups while preserving the first interactive child and explicit overrides. */}
        <Base.Popup tabIndex={undefined} data-slot="popover" className={cn("cn-popup", fit ? "cn-size-fit" : "cn-size-default", className)} {...props}
          onFocusCapture={event => {
            revealPanelFocus(event);
            props.onFocusCapture?.(event);
          }} />
      </Base.Positioner>
    </RegionPortal>
  );
}

export function PopoverTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title className={cn("cn-title", className)} {...props} />;
}

export function PopoverDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("cn-description", className)} {...props} />;
}
