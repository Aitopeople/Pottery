import * as React from "react";
import { cn } from "@/lib/utils";

export type Space = "none" | "3xs" | "2xs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
type Responsive<T> = T | { base?: T; md?: T; lg?: T };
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
const GAP = {
  base: { "none": "gap-0", "3xs": "gap-3xs", "2xs": "gap-2xs", "xs": "gap-xs", "sm": "gap-sm", "md": "gap-md", "lg": "gap-lg", "xl": "gap-xl", "2xl": "gap-2xl", "3xl": "gap-3xl" },
  md: { "none": "md:gap-0", "3xs": "md:gap-3xs", "2xs": "md:gap-2xs", "xs": "md:gap-xs", "sm": "md:gap-sm", "md": "md:gap-md", "lg": "md:gap-lg", "xl": "md:gap-xl", "2xl": "md:gap-2xl", "3xl": "md:gap-3xl" },
  lg: { "none": "lg:gap-0", "3xs": "lg:gap-3xs", "2xs": "lg:gap-2xs", "xs": "lg:gap-xs", "sm": "lg:gap-sm", "md": "lg:gap-md", "lg": "lg:gap-lg", "xl": "lg:gap-xl", "2xl": "lg:gap-2xl", "3xl": "lg:gap-3xl" },
};

const containerGap = {
  base: { "none": "gap-0", "3xs": "gap-3xs", "2xs": "gap-2xs", "xs": "gap-xs", "sm": "gap-sm", "md": "gap-md", "lg": "gap-lg", "xl": "gap-xl", "2xl": "gap-2xl", "3xl": "gap-3xl" },
  md: { "none": "@min-[42rem]/ptry-grid:gap-0", "3xs": "@min-[42rem]/ptry-grid:gap-3xs", "2xs": "@min-[42rem]/ptry-grid:gap-2xs", "xs": "@min-[42rem]/ptry-grid:gap-xs", "sm": "@min-[42rem]/ptry-grid:gap-sm", "md": "@min-[42rem]/ptry-grid:gap-md", "lg": "@min-[42rem]/ptry-grid:gap-lg", "xl": "@min-[42rem]/ptry-grid:gap-xl", "2xl": "@min-[42rem]/ptry-grid:gap-2xl", "3xl": "@min-[42rem]/ptry-grid:gap-3xl" },
  lg: { "none": "@min-[56rem]/ptry-grid:gap-0", "3xs": "@min-[56rem]/ptry-grid:gap-3xs", "2xs": "@min-[56rem]/ptry-grid:gap-2xs", "xs": "@min-[56rem]/ptry-grid:gap-xs", "sm": "@min-[56rem]/ptry-grid:gap-sm", "md": "@min-[56rem]/ptry-grid:gap-md", "lg": "@min-[56rem]/ptry-grid:gap-lg", "xl": "@min-[56rem]/ptry-grid:gap-xl", "2xl": "@min-[56rem]/ptry-grid:gap-2xl", "3xl": "@min-[56rem]/ptry-grid:gap-3xl" },
};

function responsive(table: Record<"base" | "md" | "lg", Record<Space, string>>, value: Responsive<Space> | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string") return table.base[value];
  return cn(value.base && table.base[value.base], value.md && table.md[value.md], value.lg && table.lg[value.lg]);
}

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
  /** Opt into 1 / 2 / 12 local tracks. Pair with GridItem.containerSpan. */
  container?: boolean;
  align?: "start" | "stretch";
  columns?: Columns | { base?: Columns; md?: Columns; lg?: Columns };
  gap?: Responsive<Space>;
}

export function Grid({ container, align, columns = container ? { base: 1, md: 2, lg: 12 } : { base: 4, md: 8, lg: 12 }, gap = "md", className, ...props }: GridProps) {
  const c = typeof columns === "number" ? { base: columns } : columns;
  const alignment = align === "start" ? "items-start" : align === "stretch" ? "items-stretch" : undefined;
  if (container) {
    return <div className="@container/ptry-grid min-w-0">
      <div data-slot="grid" data-responsive="container" className={cn("grid min-w-0", alignment,
        c.base && localColumns.base[c.base], c.md && localColumns.md[c.md], c.lg && localColumns.lg[c.lg],
        typeof gap === "string" ? GAP.base[gap] : responsive(containerGap, gap), className)} {...props} />
    </div>;
  }
  return <div data-slot="grid" className={cn("grid min-w-0", alignment, c.base && COLS.base[c.base], c.md && COLS.md[c.md], c.lg && COLS.lg[c.lg], responsive(GAP, gap), className)} {...props} />;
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
