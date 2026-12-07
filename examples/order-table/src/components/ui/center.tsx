import * as React from "react";
import { cn } from "@/lib/utils";

export function Center({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="center" className={cn("flex items-center justify-center", className)} {...props} />;
}
