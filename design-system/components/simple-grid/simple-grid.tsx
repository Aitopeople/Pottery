import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, gapProps, type Basis, type Responsive, type Space, type Align } from "@/lib/layout";
export type { Space } from "@/lib/layout";

const MIN = { sm: "12rem", md: "16rem", lg: "22rem" } as const;
export interface SimpleGridProps extends React.ComponentProps<"div"> {
  /** Column-first flow for uncropped media, using native CSS columns. */
  columnWidth?: React.CSSProperties["columnWidth"];
  respondTo?: Basis;
  gap?: Responsive<Space | (string & {})>;
  rowGap?: Responsive<Space | (string & {})>;
  columnGap?: Responsive<Space | (string & {})>;
  align?: Responsive<Align>;
  justifyItems?: Responsive<"start" | "center" | "end" | "stretch">;
  /** Collapse unused columns with auto-fit or reserve them with auto-fill. */
  repeat?: "auto-fill" | "auto-fit";
  minChildWidth?: keyof typeof MIN | string;
}

export function SimpleGrid({
  columnWidth, respondTo, gap = "md", rowGap, columnGap, align, justifyItems, minChildWidth = "md", repeat = "auto-fill",
  className, style, ...props
}: SimpleGridProps) {
  const min = Object.hasOwn(MIN, minChildWidth) ? MIN[minChildWidth as keyof typeof MIN] : minChildWidth;
  const gaps = gapProps(gap, columnGap, rowGap, respondTo, "md");
  if (columnWidth !== undefined) {
    return <div data-slot="simple-grid" data-flow="columns" data-space-sections=""
      className={cn("min-w-0 [&>*]:break-inside-avoid", gaps.className, className)}
      style={{ columnWidth, ...gaps.style, ...style }} {...props} />;
  }
  const sizing: React.CSSProperties & { "--ptry-cell-min": string } = { "--ptry-cell-min": min, ...gaps.style, ...style };
  const classes = cn(
    "grid min-w-0",
    repeat === "auto-fit" ? "grid-cols-[repeat(auto-fit,minmax(min(100%,var(--ptry-cell-min)),1fr))]"
      : "grid-cols-[repeat(auto-fill,minmax(min(100%,var(--ptry-cell-min)),1fr))]",
    gaps.className,
    layoutClass("align", align, respondTo),
    layoutClass("place", justifyItems, respondTo),
    className,
  );
  return <div data-slot="simple-grid" data-repeat={repeat} data-space-sections="" className={classes} style={sizing} {...props} />;
}
