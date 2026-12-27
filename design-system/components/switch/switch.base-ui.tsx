import * as React from "react";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

export function Switch({ size = "md", unstyled, classNames, className, ...props }: Omit<React.ComponentProps<typeof BaseSwitch.Root>, "className" | "children"> & {
  size?: "sm" | "md" | "lg";
  unstyled?: boolean;
  classNames?: Partial<Record<"root" | "thumb", string>>;
  className?: string;
}) {
  return (
    <BaseSwitch.Root data-slot="switch" data-size={size} className={cn(!unstyled && "cn-root", classNames?.root, className)} {...props}>
      <BaseSwitch.Thumb className={cn(!unstyled && "cn-thumb", classNames?.thumb)} />
    </BaseSwitch.Root>
  );
}
