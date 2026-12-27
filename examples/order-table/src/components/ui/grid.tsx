import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, spacingClasses, withBase, type Responsive, type Space, type Align } from "@/lib/layout";
export type { Space } from "@/lib/layout";

type Columns = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

const COLS: Record<"base" | "md" | "lg", Record<Columns, string>> = {
  base: { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6", 7: "grid-cols-7", 8: "grid-cols-8", 9: "grid-cols-9", 10: "grid-cols-10", 11: "grid-cols-11", 12: "grid-cols-12" },
  md: { 1: "md:grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4", 5: "md:grid-cols-5", 6: "md:grid-cols-6", 7: "md:grid-cols-7", 8: "md:grid-cols-8", 9: "md:grid-cols-9", 10: "md:grid-cols-10", 11: "md:grid-cols-11", 12: "md:grid-cols-12" },
  lg: { 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6", 7: "lg:grid-cols-7", 8: "lg:grid-cols-8", 9: "lg:grid-cols-9", 10: "lg:grid-cols-10", 11: "lg:grid-cols-11", 12: "lg:grid-cols-12" },
};
const SPAN: Record<"base" | "md" | "lg", Record<Columns, string>> = {
  base: { 1: "col-span-1", 2: "col-span-2", 3: "col-span-3", 4: "col-span-4", 5: "col-span-5", 6: "col-span-6", 7: "col-span-7", 8: "col-span-8", 9: "col-span-9", 10: "col-span-10", 11: "col-span-11", 12: "col-span-12" },
  md: { 1: "md:col-span-1", 2: "md:col-span-2", 3: "md:col-span-3", 4: "md:col-span-4", 5: "md:col-span-5", 6: "md:col-span-6", 7: "md:col-span-7", 8: "md:col-span-8", 9: "md:col-span-9", 10: "md:col-span-10", 11: "md:col-span-11", 12: "md:col-span-12" },
  lg: { 1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4", 5: "lg:col-span-5", 6: "lg:col-span-6", 7: "lg:col-span-7", 8: "lg:col-span-8", 9: "lg:col-span-9", 10: "lg:col-span-10", 11: "lg:col-span-11", 12: "lg:col-span-12" },
};
// The named query belongs to this grid even when a dashboard pane is much
// narrower than its viewport. All responsive tracks and gaps use the same basis.
const localColumns: Record<"base" | "md" | "lg", Record<Columns, string>> = {
  base: { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6", 7: "grid-cols-7", 8: "grid-cols-8", 9: "grid-cols-9", 10: "grid-cols-10", 11: "grid-cols-11", 12: "grid-cols-12" },
  md: { 1: "@min-[42rem]/ptry-grid:grid-cols-1", 2: "@min-[42rem]/ptry-grid:grid-cols-2", 3: "@min-[42rem]/ptry-grid:grid-cols-3", 4: "@min-[42rem]/ptry-grid:grid-cols-4", 5: "@min-[42rem]/ptry-grid:grid-cols-5", 6: "@min-[42rem]/ptry-grid:grid-cols-6", 7: "@min-[42rem]/ptry-grid:grid-cols-7", 8: "@min-[42rem]/ptry-grid:grid-cols-8", 9: "@min-[42rem]/ptry-grid:grid-cols-9", 10: "@min-[42rem]/ptry-grid:grid-cols-10", 11: "@min-[42rem]/ptry-grid:grid-cols-11", 12: "@min-[42rem]/ptry-grid:grid-cols-12" },
  lg: { 1: "@min-[56rem]/ptry-grid:grid-cols-1", 2: "@min-[56rem]/ptry-grid:grid-cols-2", 3: "@min-[56rem]/ptry-grid:grid-cols-3", 4: "@min-[56rem]/ptry-grid:grid-cols-4", 5: "@min-[56rem]/ptry-grid:grid-cols-5", 6: "@min-[56rem]/ptry-grid:grid-cols-6", 7: "@min-[56rem]/ptry-grid:grid-cols-7", 8: "@min-[56rem]/ptry-grid:grid-cols-8", 9: "@min-[56rem]/ptry-grid:grid-cols-9", 10: "@min-[56rem]/ptry-grid:grid-cols-10", 11: "@min-[56rem]/ptry-grid:grid-cols-11", 12: "@min-[56rem]/ptry-grid:grid-cols-12" },
};
const localSpans: Record<"base" | "md" | "lg", Record<Columns, string>> = {
  base: { 1: "col-span-1", 2: "col-span-2", 3: "col-span-3", 4: "col-span-4", 5: "col-span-5", 6: "col-span-6", 7: "col-span-7", 8: "col-span-8", 9: "col-span-9", 10: "col-span-10", 11: "col-span-11", 12: "col-span-12" },
  md: { 1: "@min-[42rem]/ptry-grid:col-span-1", 2: "@min-[42rem]/ptry-grid:col-span-2", 3: "@min-[42rem]/ptry-grid:col-span-3", 4: "@min-[42rem]/ptry-grid:col-span-4", 5: "@min-[42rem]/ptry-grid:col-span-5", 6: "@min-[42rem]/ptry-grid:col-span-6", 7: "@min-[42rem]/ptry-grid:col-span-7", 8: "@min-[42rem]/ptry-grid:col-span-8", 9: "@min-[42rem]/ptry-grid:col-span-9", 10: "@min-[42rem]/ptry-grid:col-span-10", 11: "@min-[42rem]/ptry-grid:col-span-11", 12: "@min-[42rem]/ptry-grid:col-span-12" },
  lg: { 1: "@min-[56rem]/ptry-grid:col-span-1", 2: "@min-[56rem]/ptry-grid:col-span-2", 3: "@min-[56rem]/ptry-grid:col-span-3", 4: "@min-[56rem]/ptry-grid:col-span-4", 5: "@min-[56rem]/ptry-grid:col-span-5", 6: "@min-[56rem]/ptry-grid:col-span-6", 7: "@min-[56rem]/ptry-grid:col-span-7", 8: "@min-[56rem]/ptry-grid:col-span-8", 9: "@min-[56rem]/ptry-grid:col-span-9", 10: "@min-[56rem]/ptry-grid:col-span-10", 11: "@min-[56rem]/ptry-grid:col-span-11", 12: "@min-[56rem]/ptry-grid:col-span-12" },
};
const containerSpans = {
  1: "col-span-full @min-[42rem]/ptry-grid:col-span-1 @min-[56rem]/ptry-grid:col-span-1",
  2: "col-span-full @min-[42rem]/ptry-grid:col-span-1 @min-[56rem]/ptry-grid:col-span-2",
  3: "col-span-full @min-[42rem]/ptry-grid:col-span-1 @min-[56rem]/ptry-grid:col-span-3",
  4: "col-span-full @min-[42rem]/ptry-grid:col-span-1 @min-[56rem]/ptry-grid:col-span-4",
  5: "col-span-full @min-[42rem]/ptry-grid:col-span-1 @min-[56rem]/ptry-grid:col-span-5",
  6: "col-span-full @min-[42rem]/ptry-grid:col-span-1 @min-[56rem]/ptry-grid:col-span-6",
  7: "col-span-full @min-[56rem]/ptry-grid:col-span-7",
  8: "col-span-full @min-[56rem]/ptry-grid:col-span-8",
  9: "col-span-full @min-[56rem]/ptry-grid:col-span-9",
  10: "col-span-full @min-[56rem]/ptry-grid:col-span-10",
  11: "col-span-full @min-[56rem]/ptry-grid:col-span-11",
  12: "col-span-full @min-[56rem]/ptry-grid:col-span-12",
};

export interface GridProps extends React.ComponentProps<"div"> {
  container?: boolean;
  gap?: Responsive<Space>;
  rowGap?: Responsive<Space>;
  columnGap?: Responsive<Space>;
  align?: Responsive<Align>;
  justifyItems?: Responsive<"start" | "center" | "end" | "stretch">;
  columns?: Responsive<Columns>;
}

export function Grid({
  container, gap = "md", rowGap, columnGap, align, justifyItems, columns = container ? { base: 1, md: 2, lg: 12 } : { base: 4, md: 8, lg: 12 },
  className, ...props
}: GridProps) {
  const c = typeof columns === "number" ? { base: columns } : { ...columns, base: columns.base ?? (container ? 1 : 4) };
  const tracks = container ? localColumns : COLS;
  const respondTo = container ? "container" : "viewport";
  // Let the same CSS query report the active preset to the inspector.
  const preset = !className?.includes("grid-cols-") && !props.style?.gridTemplateColumns;
  const counts = [c.base, c.md ?? c.base, c.lg ?? c.md ?? c.base];
  const classes = cn(
    "grid min-w-0",
    preset && (container
      ? "[--ptry-grid-at:0] @min-[42rem]/ptry-grid:[--ptry-grid-at:1] @min-[56rem]/ptry-grid:[--ptry-grid-at:2]"
      : "[--ptry-grid-at:0] md:[--ptry-grid-at:1] lg:[--ptry-grid-at:2]"),
    c.base && tracks.base[c.base], c.md && tracks.md[c.md], c.lg && tracks.lg[c.lg],
    spacingClasses("gap", withBase(gap, "md"), columnGap, rowGap, respondTo),
    layoutClass("align", align, respondTo),
    layoutClass("place", justifyItems, respondTo),
    className,
  );
  const grid = <div data-slot="grid" data-space-sections="" data-grid-tracks={preset ? counts.join(" ") : undefined} data-responsive={container ? "container" : undefined} className={classes} {...props} />;
  return container ? <div className="@container/ptry-grid min-w-0">{grid}</div> : grid;
}

export function GridItem({ span, containerSpan, className, ...props }: React.ComponentProps<"div"> & { span?: Responsive<Columns>; containerSpan?: Responsive<Columns> }) {
  if (typeof containerSpan === "object") {
    const { base, md, lg } = containerSpan;
    return <div data-slot="grid-item" className={cn("min-w-0", base && localSpans.base[base],
      md && localSpans.md[md], lg && localSpans.lg[lg], className)} {...props} />;
  }
  if (containerSpan !== undefined) {
    return <div data-slot="grid-item" className={cn("min-w-0", containerSpans[containerSpan], className)} {...props} />;
  }
  const sizes = typeof span === "number" ? { base: span } : span;
  return <div data-slot="grid-item" className={cn("min-w-0", sizes?.base && SPAN.base[sizes.base], sizes?.md && SPAN.md[sizes.md], sizes?.lg && SPAN.lg[sizes.lg], className)} {...props} />;
}
