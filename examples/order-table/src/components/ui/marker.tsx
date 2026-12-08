import * as React from "react";
import { cn } from "@/lib/utils";

export interface MarkerProps extends React.ComponentProps<"a"> {
  index: number;
  title?: string;
}

export function Marker({ index, title, className, ...props }: MarkerProps) {
  return (
    <a
      data-slot="marker"
      title={title}
      aria-label={"Source " + index + (title ? ": " + title : "")}
      className={cn("mx-3xs inline-flex h-[1.125rem] min-w-[1.125rem] -translate-y-px items-center justify-center rounded-max bg-primary-subtle px-3xs align-middle text-label-sm font-semibold text-primary no-underline hover:bg-primary hover:text-on-primary " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", className)}
      {...props}
    >
      {index}
    </a>
  );
}
