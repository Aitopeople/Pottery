import * as React from "react";
import { cn } from "@/lib/utils";

// Only add default padding outside a shell that already spaces its direct children.
export function Section({ spacing = "auto", className, ...props }: React.ComponentProps<"section"> & {
  spacing?: "auto" | "none";
}) {
  return <section data-slot="section" className={cn(
    spacing === "auto" && "[:where(:not([data-space-sections]))>&]:py-(--layout-section-gap) [:where(:not([data-space-sections]))>&]:first:pt-(--layout-page-top) [:where(:not([data-space-sections]))>&]:last:pb-(--layout-content-bottom)",
    className,
  )} {...props} />;
}
