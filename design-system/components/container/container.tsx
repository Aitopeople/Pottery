import * as React from "react";
import { cn } from "@/lib/utils";
import { widthProps, gutterClasses, layoutClass, withBase, type Basis, type Responsive, type Width, type Space, type Limit } from "@/lib/layout";

const positionClass = { start: "me-auto", center: "mx-auto", end: "ms-auto" };

export interface ContainerProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  size?: Responsive<Limit>;
  width?: Responsive<Width> | string;
  position?: Responsive<"start" | "center" | "end">;
  gutter?: "auto" | Responsive<Space>;
}

export function Container({
  respondTo, size = "2xl", width = "full", position = "center", gutter = "auto",
  className, ...props
}: ContainerProps) {
  const sizing = widthProps(width, respondTo, "full");
  const classes = cn(
    typeof position === "string" ? positionClass[position] : layoutClass("position", withBase(position, "center"), respondTo),
    gutterClasses(gutter, respondTo),
    layoutClass("limit", withBase(size, "2xl"), respondTo),
    sizing.className,
    className,
  );
  return <div data-slot="container" className={classes} {...props} style={{ ...sizing.style, ...props.style } as React.CSSProperties} />;
}
