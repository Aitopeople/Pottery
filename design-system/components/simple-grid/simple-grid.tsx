import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, gapProps, type Basis, type Responsive, type Space, type Align } from "@/lib/layout";
export type { Space } from "@/lib/layout";

const MIN = { sm: "grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))]", md: "grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))]", lg: "grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))]" } as const;
export interface SimpleGridProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  gap?: Responsive<Space | (string & {})>;
  rowGap?: Responsive<Space | (string & {})>;
  columnGap?: Responsive<Space | (string & {})>;
  align?: Responsive<Align>;
  justifyItems?: Responsive<"start" | "center" | "end" | "stretch">;
  minChildWidth?: keyof typeof MIN | string;
}

export function SimpleGrid({
  respondTo, gap = "md", rowGap, columnGap, align, justifyItems, minChildWidth = "md",
  className, style, ...props
}: SimpleGridProps) {
  const preset = Object.hasOwn(MIN, minChildWidth);
  const sizing = preset ? style : { "--ptry-cell-min": minChildWidth, ...style } as React.CSSProperties;
  const gaps = gapProps(gap, columnGap, rowGap, respondTo, "md");
  const classes = cn(
    "grid min-w-0",
    preset ? MIN[minChildWidth as keyof typeof MIN] : "grid-cols-[repeat(auto-fill,minmax(min(100%,var(--ptry-cell-min)),1fr))]",
    gaps.className,
    layoutClass("align", align, respondTo),
    layoutClass("place", justifyItems, respondTo),
    className,
  );
  return <div data-slot="simple-grid" data-space-sections="" className={classes} style={{ ...gaps.style, ...sizing }} {...props} />;
}
