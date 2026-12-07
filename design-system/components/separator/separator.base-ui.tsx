import * as React from "react";
import { Separator as Base } from "@base-ui/react/separator";
import { cn } from "@/lib/utils";

export function Separator({ className, ...props }: Omit<React.ComponentProps<typeof Base>, "className"> & { className?: string }) {
  return <Base data-slot="separator" className={cn("cn-root", className)} {...props} />;
}
