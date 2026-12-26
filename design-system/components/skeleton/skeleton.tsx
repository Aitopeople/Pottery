import * as React from "react";
import { cn } from "@/lib/utils";

const shapes = { rect: "rounded-md", circle: "rounded-max" } as const;

const lines = {
  "label-sm": "text-label-sm",
  "body-sm": "text-body-sm",
  "body-md": "text-body-md",
  "section-title": "text-section-title",
  numeric: "text-numeric",
} as const;

export interface SkeletonProps extends React.ComponentProps<"div"> {
  /** Use circle for an avatar, rect for a block or line. */
  shape?: "rect" | "circle";
  /** Reserve one line of the given text role, including at a larger text size. */
  line?: "label-sm" | "body-sm" | "body-md" | "section-title" | "numeric";
}

export function Skeleton({ className, shape = "rect", line, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("animate-pulse bg-surface-muted motion-reduce:animate-none", shapes[shape], line && "h-[1lh]", line && lines[line], className)}
      {...props}
    />
  );
}
