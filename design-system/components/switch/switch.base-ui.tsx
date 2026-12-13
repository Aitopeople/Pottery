import * as React from "react";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

export function Switch({ size = "md", className, ...props }: Omit<React.ComponentProps<typeof BaseSwitch.Root>, "className" | "children"> & { size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <BaseSwitch.Root data-slot="switch" data-size={size} className={cn("cn-root", className)} {...props}>
      <BaseSwitch.Thumb className="cn-thumb" />
    </BaseSwitch.Root>
  );
}
