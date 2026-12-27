import * as React from "react";
import { cn } from "@/lib/utils";

// Only adjacent siblings need a gap. A shell already spaces its children, including wrappers.
export function Section({ spacing = "auto", className, ...props }: React.ComponentProps<"section"> & {
  spacing?: "auto" | "none";
}) {
  return <section data-slot="section" className={cn(
    spacing === "auto" && "[:where(:not([data-space-sections]))>:where([data-slot=section])+&]:mt-(--layout-section-gap)",
    className,
  )} {...props} />;
}
