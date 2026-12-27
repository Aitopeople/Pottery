import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, type Basis, type Responsive, type Space, type Align, type Justify, type Direction } from "@/lib/layout";
export type { Space } from "@/lib/layout";

export interface FlexProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  gap?: Responsive<Space>;
  rowGap?: Responsive<Space>;
  columnGap?: Responsive<Space>;
  align?: Responsive<Align>;
  direction?: Responsive<Direction>;
  justify?: Responsive<Justify>;
  wrap?: boolean;
}

export function Flex({
  respondTo, gap, rowGap, columnGap, align, direction = "row", justify, wrap,
  className, ...props
}: FlexProps) {
  const classes = cn(
    "flex min-w-0",
    wrap && "flex-wrap",
    layoutClass("gap", gap, respondTo),
    layoutClass("gap-y", rowGap, respondTo),
    layoutClass("gap-x", columnGap, respondTo),
    layoutClass("align", align, respondTo),
    layoutClass("direction", direction, respondTo),
    layoutClass("justify", justify, respondTo),
    className,
  );
  return <div data-slot="flex" className={classes} {...props} />;
}
