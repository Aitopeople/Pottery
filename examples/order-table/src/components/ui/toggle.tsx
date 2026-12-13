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
      className={cn("relative inline-flex items-center justify-center gap-xs rounded-md text-body-sm font-medium text-fg-subtle transition-[color,background-color,border-color,scale] duration-instant ease-out active:not-data-disabled:scale-(--motion-scale-press) hover:not-data-disabled:not-data-pressed:bg-surface-muted hover:not-data-disabled:not-data-pressed:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-pressed:bg-primary-subtle data-pressed:text-primary-fg data-pressed:after:absolute data-pressed:after:inset-x-xs data-pressed:after:bottom-3xs data-pressed:after:border-b-2 data-disabled:opacity-50", iconOnly ? "size-control-md shrink-0" : "min-h-control-md max-w-full wrap-anywhere px-sm py-2xs", className)}
      {...props}
    />
  );
}
