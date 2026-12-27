import * as React from "react";
import { cn } from "@/lib/utils";
import { widthProps, layoutClass, spacingClasses, type Basis, type Responsive, type Space, type Width, type Limit, type TextAlign } from "@/lib/layout";
export type { Space } from "@/lib/layout";

export interface BoxProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  p?: Responsive<Space>;
  px?: Responsive<Space>;
  py?: Responsive<Space>;
  width?: Responsive<Width> | string;
  maxWidth?: Responsive<Limit>;
  textAlign?: Responsive<TextAlign>;
}

export function Box({
  respondTo, p, px, py, width, maxWidth, textAlign,
  className, ...props
}: BoxProps) {
  const sizing = widthProps(width, respondTo);
  const classes = cn(
    spacingClasses("p", p, px, py, respondTo),
    sizing.className,
    layoutClass("limit", maxWidth, respondTo),
    layoutClass("text", textAlign, respondTo),
    className,
  );
  return <div data-slot="box" className={classes} {...props} style={{ ...sizing.style, ...props.style } as React.CSSProperties} />;
}
