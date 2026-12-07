import * as React from "react";
import { cn } from "@/lib/utils";

export type Space = "none" | "3xs" | "2xs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
type Responsive<T> = T | { base?: T; md?: T; lg?: T };

const GAP = {
  base: { "none": "gap-0", "3xs": "gap-3xs", "2xs": "gap-2xs", "xs": "gap-xs", "sm": "gap-sm", "md": "gap-md", "lg": "gap-lg", "xl": "gap-xl", "2xl": "gap-2xl", "3xl": "gap-3xl" },
  md: { "none": "md:gap-0", "3xs": "md:gap-3xs", "2xs": "md:gap-2xs", "xs": "md:gap-xs", "sm": "md:gap-sm", "md": "md:gap-md", "lg": "md:gap-lg", "xl": "md:gap-xl", "2xl": "md:gap-2xl", "3xl": "md:gap-3xl" },
  lg: { "none": "lg:gap-0", "3xs": "lg:gap-3xs", "2xs": "lg:gap-2xs", "xs": "lg:gap-xs", "sm": "lg:gap-sm", "md": "lg:gap-md", "lg": "lg:gap-lg", "xl": "lg:gap-xl", "2xl": "lg:gap-2xl", "3xl": "lg:gap-3xl" },
};

function responsive(table: Record<"base" | "md" | "lg", Record<Space, string>>, value: Responsive<Space> | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string") return table.base[value];
  return cn(value.base && table.base[value.base], value.md && table.md[value.md], value.lg && table.lg[value.lg]);
}

export interface WrapProps extends React.ComponentProps<"div"> {
  gap?: Responsive<Space>;
}

export function Wrap({ gap = "xs", className, ...props }: WrapProps) {
  return <div data-slot="wrap" className={cn("flex flex-wrap items-center", responsive(GAP, gap), className)} {...props} />;
}
