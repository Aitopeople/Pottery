import * as React from "react";
import { cn } from "@/lib/utils";

export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return <kbd data-slot="kbd" className={cn("inline-flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-sm border border-b-2 border-line-strong bg-surface-subtle px-2xs font-mono text-label-sm text-fg", className)} {...props} />;
}
