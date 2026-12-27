import * as React from "react";
import { cn } from "@/lib/utils";
import { gutterClasses, layoutClass, withBase, type Basis, type Responsive, type Width, type Space, type Limit } from "@/lib/layout";

const positionClass = { start: "me-auto", center: "mx-auto", end: "ms-auto" };

export interface ContainerProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  size?: Responsive<Limit>;
  width?: Responsive<Width>;
  position?: Responsive<"start" | "center" | "end">;
  gutter?: "auto" | Responsive<Space>;
}

export function Container({
  respondTo, size = "2xl", width = "full", position = "center", gutter = "auto",
  className, ...props
}: ContainerProps) {
  const classes = cn(
    typeof position === "string" ? positionClass[position] : layoutClass("position", withBase(position, "center"), respondTo),
    gutterClasses(gutter, respondTo),
    layoutClass("limit", withBase(size, "2xl"), respondTo),
    layoutClass("width", withBase(width, "full"), respondTo),
    className,
  );
  return <div data-slot="container" className={classes} {...props} />;
}
