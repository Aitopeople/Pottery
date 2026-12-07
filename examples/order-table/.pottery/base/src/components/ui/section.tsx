import * as React from "react";
import { cn } from "@/lib/utils";

export function Section({ className, ...props }: React.ComponentProps<"section">) {
  return <section data-slot="section" className={cn("py-(--layout-section-gap) first:pt-(--layout-page-top) last:pb-(--layout-content-bottom)", className)} {...props} />;
}
