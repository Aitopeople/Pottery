import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, type Basis, type Responsive, type Space, type Align, type Justify, type Direction } from "@/lib/layout";
export type { Space } from "@/lib/layout";

export interface StackProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  gap?: Responsive<Space>;
  rowGap?: Responsive<Space>;
  columnGap?: Responsive<Space>;
  align?: Responsive<Align>;
  direction?: Responsive<Direction>;
  justify?: Responsive<Justify>;
  wrap?: boolean;
  shrinkChildren?: boolean;
}

export function Stack({
  respondTo, gap = "md", rowGap, columnGap, align, direction = "column", justify, wrap, shrinkChildren,
  className, ...props
}: StackProps) {
  const classes = cn(
    "flex min-w-0",
    wrap && "flex-wrap",
    shrinkChildren && "[&>:not(svg)]:min-w-0 [&>:not(svg)]:max-w-full",
    layoutClass("gap", gap, respondTo),
    layoutClass("gap-y", rowGap, respondTo),
    layoutClass("gap-x", columnGap, respondTo),
    layoutClass("align", align, respondTo),
    layoutClass("direction", direction, respondTo),
    layoutClass("justify", justify, respondTo),
    className,
  );
  return <div data-slot="stack" className={classes} {...props} />;
}

export function HStack(props: Omit<StackProps, "direction">) {
  return <Stack direction="row" align="center" {...props} />;
}

export function VStack(props: Omit<StackProps, "direction">) {
  return <Stack direction="column" {...props} />;
}
