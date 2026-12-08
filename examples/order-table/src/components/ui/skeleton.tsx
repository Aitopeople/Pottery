import * as React from "react";
import { cn } from "@/lib/utils";

const shapes = { rect: "rounded-md", circle: "rounded-max" } as const;

/** `shape="circle"` for an avatar placeholder; size it with `className`. */
export function Skeleton({ className, shape = "rect", ...props }: React.ComponentProps<"div"> & { shape?: keyof typeof shapes }) {
  return <div data-slot="skeleton" aria-hidden className={cn("animate-pulse bg-surface-muted motion-reduce:animate-none", shapes[shape], className)} {...props} />;
}
