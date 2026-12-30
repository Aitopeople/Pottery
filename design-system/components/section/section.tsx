import * as React from "react";
import { cn } from "@/lib/utils";

import { gapProps, type Basis, type Gap } from "@/lib/layout";

export interface SectionProps extends React.ComponentProps<"section"> {
  as?: "section" | "header" | "footer";
  spacing?: "auto" | "none";
  /** Direct children only. Leave unset to preserve normal flow. */
  gap?: Gap;
  rowGap?: Gap;
  columnGap?: Gap;
  respondTo?: Basis;
}

export function Section({ as: Tag = "section", spacing = "none", gap, rowGap, columnGap, respondTo, className, style, ...props }: SectionProps) {
  const spaced = gap !== undefined || rowGap !== undefined || columnGap !== undefined;
  const inner = spaced ? gapProps(gap, columnGap, rowGap, respondTo) : undefined;
  return <Tag data-slot="section" data-space-sections={spaced ? "" : undefined} className={cn(
    spacing === "auto" && "[:where(:not([data-space-sections]))>:where([data-slot=section])+&]:mt-(--layout-section-gap)",
    spaced && "flex min-w-0 flex-col", inner?.className, className,
  )} style={inner ? { ...inner.style, ...style } : style} {...props} />;
}
