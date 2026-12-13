import * as React from "react";
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { cn } from "@/lib/utils";

export interface CheckboxProps extends Omit<React.ComponentProps<typeof BaseCheckbox.Root>, "className"> {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Checkbox({ size = "md", className, ...props }: CheckboxProps) {
  return (
    <BaseCheckbox.Root data-slot="checkbox" data-size={size} className={cn("cn-root", className)} {...props}>
      <BaseCheckbox.Indicator
        className="cn-indicator"
        render={(indicatorProps, state) => (
          <span {...indicatorProps}>
            {state.indeterminate ? (
              <svg viewBox="0 0 12 12" aria-hidden className="cn-icon">
                <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 12 12" aria-hidden className="cn-icon">
                <path d="M2.5 6.25 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        )}
      />
    </BaseCheckbox.Root>
  );
}
