import * as React from "react";
import { cn } from "@/lib/utils";
import { widthProps, lengthProps, gutterProps, layoutClass, withBase, type Basis, type Responsive, type Width, type Space, type Limit } from "@/lib/layout";

const positionClass = { start: "me-auto", center: "mx-auto", end: "ms-auto" };

export interface ContainerProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  size?: Responsive<Limit | (string & {})>;
  width?: Responsive<Width | (string & {})>;
  position?: Responsive<"start" | "center" | "end">;
  gutter?: "auto" | Responsive<Space | (string & {})>;
}

export function Container({
  respondTo, size = "2xl", width = "full", position = "center", gutter = "auto",
  className, ...props
}: ContainerProps) {
  const insets = gutterProps(gutter, respondTo);
  const sizing = widthProps(width, respondTo, "full");
  const limit = lengthProps("limit", size, respondTo, "2xl");
  const classes = cn(
    typeof position === "string" ? positionClass[position] : layoutClass("position", withBase(position, "center"), respondTo),
    insets.className,
    limit.className,
    sizing.className,
    className,
  );
  return <div data-slot="container" className={classes} {...props} style={{ ...sizing.style, ...limit.style, ...insets.style, ...props.style } as React.CSSProperties} />;
}
