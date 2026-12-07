import * as React from "react";
import { cn } from "@/lib/utils";

export function ButtonGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="button-group"
      className={cn(
        "inline-flex items-stretch [&>*]:rounded-none! [&>*:first-child]:rounded-l-(--button-radius)! [&>*:last-child]:rounded-r-(--button-radius)! [&>*+*]:-ml-px",
        className,
      )}
      {...props}
    />
  );
}
