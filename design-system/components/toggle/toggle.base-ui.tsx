import * as React from "react";
import { Toggle as Base } from "@base-ui/react/toggle";
import { cn } from "@/lib/utils";

export function Toggle({ className, ...props }: Omit<React.ComponentProps<typeof Base>, "className"> & { className?: string }) {
  return <Base data-slot="toggle" className={cn("cn-root", className)} {...props} />;
}
