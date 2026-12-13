import * as React from "react";
import { cn } from "@/lib/utils";

export function ButtonGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="button-group"
      // Each button overlaps the previous one by 1px, so a later sibling would paint over the focus
      // ring of the one before it. Lift the focused button above its neighbours to keep the ring whole.
      className={cn(
        "inline-flex max-w-full flex-wrap items-stretch gap-y-px [&>*]:rounded-none! [&>*:first-child]:rounded-l-(--button-radius)! [&>*:last-child]:rounded-r-(--button-radius)! [&>*+*]:-ml-px [&>*:focus-visible]:relative [&>*:focus-visible]:z-10",
        className,
      )}
      {...props}
    />
  );
}
