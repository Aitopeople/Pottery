import * as React from "react";
import { Toggle as Base } from "@base-ui/react/toggle";
import { cn } from "@/lib/utils";

export interface ToggleProps extends Omit<React.ComponentProps<typeof Base>, "className"> {
  /** Square control for a single icon. Keep its accessible name stable when pressed. */
  iconOnly?: boolean;
  className?: string;
}

export function Toggle({ iconOnly = false, className, ...props }: ToggleProps) {
  return (
    <Base
      data-slot="toggle"
      data-icon-only={iconOnly || undefined}
      className={cn("cn-root", iconOnly ? "cn-icon" : "cn-label", className)}
      {...props}
    />
  );
}
