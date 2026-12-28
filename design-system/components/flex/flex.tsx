import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, gapProps, withBase, type Basis, type Responsive, type Space, type Align, type Justify, type Direction } from "@/lib/layout";
export type { Space } from "@/lib/layout";

export interface FlexProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  gap?: Responsive<Space | (string & {})>;
  rowGap?: Responsive<Space | (string & {})>;
  columnGap?: Responsive<Space | (string & {})>;
  align?: Responsive<Align>;
  direction?: Responsive<Direction>;
  justify?: Responsive<Justify>;
  wrap?: boolean;
}

export function Flex({
  respondTo, gap, rowGap, columnGap, align, direction = "row", justify, wrap,
  className, ...props
}: FlexProps) {
  const gaps = gapProps(gap, columnGap, rowGap, respondTo);
  const classes = cn(
    "flex min-w-0",
    wrap && "flex-wrap",
    gaps.className,
    layoutClass("align", align, respondTo),
    layoutClass("direction", withBase(direction, "row"), respondTo),
    layoutClass("justify", justify, respondTo),
    className,
  );
  return <div data-slot="flex" data-space-sections="" className={classes} {...props} style={{ ...gaps.style, ...props.style }} />;
}
