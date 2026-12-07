import * as React from "react";
import { cn } from "@/lib/utils";

export type Space = "none" | "3xs" | "2xs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
type Responsive<T> = T | { base?: T; md?: T; lg?: T };

const GAP = {
  base: { "none": "gap-0", "3xs": "gap-3xs", "2xs": "gap-2xs", "xs": "gap-xs", "sm": "gap-sm", "md": "gap-md", "lg": "gap-lg", "xl": "gap-xl", "2xl": "gap-2xl", "3xl": "gap-3xl" },
  md: { "none": "md:gap-0", "3xs": "md:gap-3xs", "2xs": "md:gap-2xs", "xs": "md:gap-xs", "sm": "md:gap-sm", "md": "md:gap-md", "lg": "md:gap-lg", "xl": "md:gap-xl", "2xl": "md:gap-2xl", "3xl": "md:gap-3xl" },
  lg: { "none": "lg:gap-0", "3xs": "lg:gap-3xs", "2xs": "lg:gap-2xs", "xs": "lg:gap-xs", "sm": "lg:gap-sm", "md": "lg:gap-md", "lg": "lg:gap-lg", "xl": "lg:gap-xl", "2xl": "lg:gap-2xl", "3xl": "lg:gap-3xl" },
};
const DIRECTION = { row: "flex-row", column: "flex-col", "row-reverse": "flex-row-reverse", "column-reverse": "flex-col-reverse" } as const;
const ALIGN = { start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch", baseline: "items-baseline" } as const;
const JUSTIFY = { start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between", around: "justify-around" } as const;

function responsive(table: Record<"base" | "md" | "lg", Record<Space, string>>, value: Responsive<Space> | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string") return table.base[value];
  return cn(value.base && table.base[value.base], value.md && table.md[value.md], value.lg && table.lg[value.lg]);
}

export interface FlexProps extends React.ComponentProps<"div"> {
  direction?: keyof typeof DIRECTION;
  gap?: Responsive<Space>;
  align?: keyof typeof ALIGN;
  justify?: keyof typeof JUSTIFY;
  wrap?: boolean;
}

export function Flex({ direction = "row", gap, align, justify, wrap, className, ...props }: FlexProps) {
  return <div data-slot="flex" className={cn("flex", DIRECTION[direction], responsive(GAP, gap), align && ALIGN[align], justify && JUSTIFY[justify], wrap && "flex-wrap", className)} {...props} />;
}
