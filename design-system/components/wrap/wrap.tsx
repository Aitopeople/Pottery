import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, gapProps, type Basis, type Responsive, type Space, type Align, type Justify, type Direction } from "@/lib/layout";
export type { Space } from "@/lib/layout";

export interface WrapProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  gap?: Responsive<Space | (string & {})>;
  rowGap?: Responsive<Space | (string & {})>;
  columnGap?: Responsive<Space | (string & {})>;
  align?: Responsive<Align>;
  direction?: Responsive<Direction>;
  justify?: Responsive<Justify>;
}

export function Wrap({
  respondTo, gap = "xs", rowGap, columnGap, align, direction, justify,
  className, ...props
}: WrapProps) {
  const gaps = gapProps(gap, columnGap, rowGap, respondTo, "xs");
  const classes = cn(
    "flex min-w-0",
    "flex-wrap items-center",
    gaps.className,
    layoutClass("align", align, respondTo),
    layoutClass("direction", direction, respondTo),
    layoutClass("justify", justify, respondTo),
    className,
  );
  return <div data-slot="wrap" data-space-sections="" className={classes} {...props} style={{ ...gaps.style, ...props.style }} />;
}
