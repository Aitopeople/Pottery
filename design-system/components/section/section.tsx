import * as React from "react";
import { cn } from "@/lib/utils";

// Opt into rhythm for plain document flow. Any parent can provide its own layout.
export function Section({ spacing = "none", className, ...props }: React.ComponentProps<"section"> & {
  spacing?: "auto" | "none";
}) {
  return <section data-slot="section" className={cn(
    spacing === "auto" && "[:where(:not([data-space-sections]))>:where([data-slot=section])+&]:mt-(--layout-section-gap)",
    className,
  )} {...props} />;
}
