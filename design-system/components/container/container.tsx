import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, type Basis, type Responsive, type Width, type Limit } from "@/lib/layout";

const positionClass = { start: "me-auto", center: "mx-auto", end: "ms-auto" };

export interface ContainerProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  size?: Responsive<Limit>;
  width?: Responsive<Width>;
  position?: "start" | "center" | "end";
  gutter?: "auto" | "none";
}

export function Container({
  respondTo, size = "2xl", width = "full", position = "center", gutter = "auto",
  className, ...props
}: ContainerProps) {
  const classes = cn(
    positionClass[position],
    gutter === "auto" && (respondTo === "container" ? "px-(--layout-gutter-narrow) @min-[56rem]:px-(--layout-gutter)" : "px-(--layout-gutter-narrow) lg:px-(--layout-gutter)"),
    layoutClass("limit", size, respondTo),
    layoutClass("width", width, respondTo),
    className,
  );
  return <div data-slot="container" className={classes} {...props} />;
}
