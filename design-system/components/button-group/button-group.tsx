import * as React from "react";
import { cn } from "@/lib/utils";

export function ButtonGroup({ joined = true, className, ...props }: React.ComponentProps<"div"> & { joined?: boolean }) {
  return (
    <div
      role="group"
      data-slot="button-group"
      // Each button overlaps the previous one by 1px, so a later sibling would paint over the focus
      // ring of the one before it. Lift the focused button above its neighbours to keep the ring whole.
      // The rounded ends skip the hidden helpers an open popup adds beside its trigger.
      className={cn(
        "inline-flex max-w-full flex-wrap items-stretch gap-y-px",
        joined && "[&>*]:rounded-none [&>*:nth-child(1_of_:not([hidden],[data-base-ui-focus-guard],[aria-owns]:empty))]:rounded-l-(--button-radius) [&>*:nth-last-child(1_of_:not([hidden],[data-base-ui-focus-guard],[aria-owns]:empty))]:rounded-r-(--button-radius) [&>*+*]:-ml-px [&>*:focus-visible]:relative [&>*:focus-visible]:z-10",
        className,
      )}
      {...props}
    />
  );
}
