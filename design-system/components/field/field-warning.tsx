import type * as React from "react";
import { cn } from "@/lib/utils";

/** A descriptive note. Associate by id with one control or a group. */
export function FieldWarning({ className, ...props }: React.ComponentProps<"p">) {
  return <p {...props} data-slot="field-warning" className={cn("text-body-sm text-warning-fg", className)} />;
}
