import * as React from "react";
import { cn } from "@/lib/utils";

export type Space = "none" | "3xs" | "2xs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
type Responsive<T> = T | { base?: T; md?: T; lg?: T };

// Complete class strings only: Tailwind finds classes by scanning source text, so they cannot be built from parts.
const GAP: Record<"base" | "md" | "lg", Record<Space, string>> = {
  base: { none: "gap-0", "3xs": "gap-3xs", "2xs": "gap-2xs", xs: "gap-xs", sm: "gap-sm", md: "gap-md", lg: "gap-lg", xl: "gap-xl", "2xl": "gap-2xl", "3xl": "gap-3xl" },
  md: { none: "md:gap-0", "3xs": "md:gap-3xs", "2xs": "md:gap-2xs", xs: "md:gap-xs", sm: "md:gap-sm", md: "md:gap-md", lg: "md:gap-lg", xl: "md:gap-xl", "2xl": "md:gap-2xl", "3xl": "md:gap-3xl" },
  lg: { none: "lg:gap-0", "3xs": "lg:gap-3xs", "2xs": "lg:gap-2xs", xs: "lg:gap-xs", sm: "lg:gap-sm", md: "lg:gap-md", lg: "lg:gap-lg", xl: "lg:gap-xl", "2xl": "lg:gap-2xl", "3xl": "lg:gap-3xl" },
};
const DIRECTION = { row: "flex-row", column: "flex-col" } as const;
const ALIGN = { start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch", baseline: "items-baseline" } as const;
const JUSTIFY = { start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between" } as const;

function gapClasses(gap: Responsive<Space>): string {
  if (typeof gap === "string") return GAP.base[gap];
  return cn(gap.base && GAP.base[gap.base], gap.md && GAP.md[gap.md], gap.lg && GAP.lg[gap.lg]);
}

export interface StackProps extends React.ComponentProps<"div"> {
  direction?: keyof typeof DIRECTION;
  gap?: Responsive<Space>;
  align?: keyof typeof ALIGN;
  justify?: keyof typeof JUSTIFY;
  wrap?: boolean;
  /** Let non-icon children shrink inside a constrained panel. */
  shrinkChildren?: boolean;
}

export function Stack({ direction = "column", gap = "md", align, justify, wrap, shrinkChildren, className, ...props }: StackProps) {
  return (
    <div
      data-slot="stack"
      className={cn("flex min-w-0", shrinkChildren && "[&>:not(svg)]:min-w-0 [&>:not(svg)]:max-w-full", DIRECTION[direction], gapClasses(gap), align && ALIGN[align], justify && JUSTIFY[justify], wrap && "flex-wrap", className)}
      {...props}
    />
  );
}

export function HStack(props: Omit<StackProps, "direction">) {
  return <Stack direction="row" align="center" {...props} />;
}

export function VStack(props: Omit<StackProps, "direction">) {
  return <Stack direction="column" {...props} />;
}
