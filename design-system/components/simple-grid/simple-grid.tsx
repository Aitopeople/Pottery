import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, type Basis, type Responsive, type Space, type Align } from "@/lib/layout";
export type { Space } from "@/lib/layout";

const MIN = { sm: "grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))]", md: "grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))]", lg: "grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))]" } as const;
export interface SimpleGridProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  gap?: Responsive<Space>;
  rowGap?: Responsive<Space>;
  columnGap?: Responsive<Space>;
  align?: Responsive<Align>;
  justifyItems?: Responsive<"start" | "center" | "end" | "stretch">;
  minChildWidth?: keyof typeof MIN;
}

export function SimpleGrid({
  respondTo, gap = "md", rowGap, columnGap, align, justifyItems, minChildWidth = "md",
  className, ...props
}: SimpleGridProps) {
  const classes = cn(
    "grid min-w-0",
    MIN[minChildWidth],
    layoutClass("gap", gap, respondTo),
    layoutClass("gap-y", rowGap, respondTo),
    layoutClass("gap-x", columnGap, respondTo),
    layoutClass("align", align, respondTo),
    layoutClass("place", justifyItems, respondTo),
    className,
  );
  return <div data-slot="simple-grid" className={classes} {...props} />;
}
