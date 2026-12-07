import * as React from "react";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: Omit<React.ComponentProps<typeof BaseSwitch.Root>, "className" | "children"> & { className?: string }) {
  return (
    <BaseSwitch.Root data-slot="switch" className={cn("cn-root", className)} {...props}>
      <BaseSwitch.Thumb className="cn-thumb" />
    </BaseSwitch.Root>
  );
}
