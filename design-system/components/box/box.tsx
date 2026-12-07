import * as React from "react";
import { cn } from "@/lib/utils";

export type Space = "none" | "3xs" | "2xs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
type Responsive<T> = T | { base?: T; md?: T; lg?: T };

// Complete class strings only: Tailwind finds classes by scanning source text.
const P = {
  base: { "none": "p-0", "3xs": "p-3xs", "2xs": "p-2xs", "xs": "p-xs", "sm": "p-sm", "md": "p-md", "lg": "p-lg", "xl": "p-xl", "2xl": "p-2xl", "3xl": "p-3xl" },
  md: { "none": "md:p-0", "3xs": "md:p-3xs", "2xs": "md:p-2xs", "xs": "md:p-xs", "sm": "md:p-sm", "md": "md:p-md", "lg": "md:p-lg", "xl": "md:p-xl", "2xl": "md:p-2xl", "3xl": "md:p-3xl" },
  lg: { "none": "lg:p-0", "3xs": "lg:p-3xs", "2xs": "lg:p-2xs", "xs": "lg:p-xs", "sm": "lg:p-sm", "md": "lg:p-md", "lg": "lg:p-lg", "xl": "lg:p-xl", "2xl": "lg:p-2xl", "3xl": "lg:p-3xl" },
};
const PX = {
  base: { "none": "px-0", "3xs": "px-3xs", "2xs": "px-2xs", "xs": "px-xs", "sm": "px-sm", "md": "px-md", "lg": "px-lg", "xl": "px-xl", "2xl": "px-2xl", "3xl": "px-3xl" },
  md: { "none": "md:px-0", "3xs": "md:px-3xs", "2xs": "md:px-2xs", "xs": "md:px-xs", "sm": "md:px-sm", "md": "md:px-md", "lg": "md:px-lg", "xl": "md:px-xl", "2xl": "md:px-2xl", "3xl": "md:px-3xl" },
  lg: { "none": "lg:px-0", "3xs": "lg:px-3xs", "2xs": "lg:px-2xs", "xs": "lg:px-xs", "sm": "lg:px-sm", "md": "lg:px-md", "lg": "lg:px-lg", "xl": "lg:px-xl", "2xl": "lg:px-2xl", "3xl": "lg:px-3xl" },
};
const PY = {
  base: { "none": "py-0", "3xs": "py-3xs", "2xs": "py-2xs", "xs": "py-xs", "sm": "py-sm", "md": "py-md", "lg": "py-lg", "xl": "py-xl", "2xl": "py-2xl", "3xl": "py-3xl" },
  md: { "none": "md:py-0", "3xs": "md:py-3xs", "2xs": "md:py-2xs", "xs": "md:py-xs", "sm": "md:py-sm", "md": "md:py-md", "lg": "md:py-lg", "xl": "md:py-xl", "2xl": "md:py-2xl", "3xl": "md:py-3xl" },
  lg: { "none": "lg:py-0", "3xs": "lg:py-3xs", "2xs": "lg:py-2xs", "xs": "lg:py-xs", "sm": "lg:py-sm", "md": "lg:py-md", "lg": "lg:py-lg", "xl": "lg:py-xl", "2xl": "lg:py-2xl", "3xl": "lg:py-3xl" },
};

function responsive(table: Record<"base" | "md" | "lg", Record<Space, string>>, value: Responsive<Space> | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string") return table.base[value];
  return cn(value.base && table.base[value.base], value.md && table.md[value.md], value.lg && table.lg[value.lg]);
}

export interface BoxProps extends React.ComponentProps<"div"> {
  p?: Responsive<Space>;
  px?: Responsive<Space>;
  py?: Responsive<Space>;
}

export function Box({ p, px, py, className, ...props }: BoxProps) {
  return <div data-slot="box" className={cn(responsive(P, p), responsive(PX, px), responsive(PY, py), className)} {...props} />;
}
