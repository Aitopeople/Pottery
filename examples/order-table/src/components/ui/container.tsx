import * as React from "react";
import { cn } from "@/lib/utils";

// Complete class strings only, so Tailwind can find them in the source.
const SIZE = {
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  none: "max-w-none",
} as const;

export interface ContainerProps extends React.ComponentProps<"div"> {
  /** Max width from the container tokens. Forms and long text stay at `md` even in the business preset. */
  size?: keyof typeof SIZE;
}

export function Container({ size = "2xl", className, ...props }: ContainerProps) {
  return <div data-slot="container" className={cn("mx-auto w-full px-md lg:px-lg", SIZE[size], className)} {...props} />;
}
