import * as React from "react";
import { cn } from "@/lib/utils";
import { widthProps, layoutClass, spacingProps, lengthProps, type Basis, type Responsive, type Space, type Width, type Limit, type TextAlign } from "@/lib/layout";
export type { Space } from "@/lib/layout";

export interface BoxProps extends React.ComponentProps<"div"> {
  respondTo?: Basis;
  p?: Responsive<Space | (string & {})>;
  px?: Responsive<Space | (string & {})>;
  py?: Responsive<Space | (string & {})>;
  width?: Responsive<Width | (string & {})>;
  maxWidth?: Responsive<Limit | (string & {})>;
  textAlign?: Responsive<TextAlign>;
}

export function Box({
  respondTo, p, px, py, width, maxWidth, textAlign,
  className, ...props
}: BoxProps) {
  const sizing = widthProps(width, respondTo);
  const padding = spacingProps("p", p, px, py, respondTo);
  const limit = lengthProps("limit", maxWidth, respondTo);
  const classes = cn(
    padding.className,
    sizing.className,
    limit.className,
    layoutClass("text", textAlign, respondTo),
    className,
  );
  return <div data-slot="box" className={classes} {...props} style={{ ...sizing.style, ...padding.style, ...limit.style, ...props.style } as React.CSSProperties} />;
}
