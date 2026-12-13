import * as React from "react";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: Omit<React.ComponentProps<typeof BaseSwitch.Root>, "className" | "children"> & { className?: string }) {
  return (
    <BaseSwitch.Root data-slot="switch" className={cn("relative inline-flex h-[1.5rem] min-h-(--spacing-lg) border-y-[0.125rem] border-transparent bg-clip-padding w-[2.25rem] shrink-0 items-center rounded-max bg-line-strong p-3xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-checked:bg-primary data-disabled:opacity-50 data-invalid:ring-1 data-invalid:ring-danger-fg", className)} {...props}>
      <BaseSwitch.Thumb className="size-[1rem] rounded-max bg-surface shadow-sm transition-transform data-checked:translate-x-[1rem] rtl:data-checked:-translate-x-[1rem]" />
    </BaseSwitch.Root>
  );
}
