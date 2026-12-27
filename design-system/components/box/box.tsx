import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, type Basis, type Responsive, type Space, type Width, type Limit, type TextAlign } from "@/lib/layout";
export type { Space } from "@/lib/layout";

export interface BoxProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  p?: Responsive<Space>;
  px?: Responsive<Space>;
  py?: Responsive<Space>;
  width?: Responsive<Width>;
  maxWidth?: Responsive<Limit>;
  textAlign?: Responsive<TextAlign>;
}

export function Box({
  respondTo, p, px, py, width, maxWidth, textAlign,
  className, ...props
}: BoxProps) {
  const classes = cn(
    layoutClass("p", p, respondTo),
    layoutClass("px", px, respondTo),
    layoutClass("py", py, respondTo),
    layoutClass("width", width, respondTo),
    layoutClass("limit", maxWidth, respondTo),
    layoutClass("text", textAlign, respondTo),
    className,
  );
  return <div data-slot="box" className={classes} {...props} />;
}
