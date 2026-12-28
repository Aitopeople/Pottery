import * as React from "react";
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { cn } from "@/lib/utils";

export interface CheckboxProps extends Omit<React.ComponentProps<typeof BaseCheckbox.Root>, "className"> {
  size?: "sm" | "md" | "lg";
  unstyled?: boolean;
  renderIndicator?: (state: { indeterminate: boolean }) => React.ReactNode;
  classNames?: Partial<Record<"root" | "indicator" | "icon", string>>;
  className?: string;
}

export function Checkbox({ size = "md", unstyled, renderIndicator, classNames, className, ...props }: CheckboxProps) {
  return (
    <BaseCheckbox.Root data-slot="checkbox" data-size={size} className={cn(!unstyled && "cn-root", classNames?.root, className)} {...props}>
      <BaseCheckbox.Indicator
        className={cn(!unstyled && "cn-indicator", classNames?.indicator)}
        render={(indicatorProps, state) => (
          <span {...indicatorProps} aria-hidden>
            {renderIndicator ? renderIndicator({ indeterminate: state.indeterminate }) : state.indeterminate ? (
              <svg viewBox="0 0 12 12" aria-hidden className={cn(!unstyled && "cn-icon", classNames?.icon)}>
                <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 12 12" aria-hidden className={cn(!unstyled && "cn-icon", classNames?.icon)}>
                <path d="M2.5 6.25 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        )}
      />
    </BaseCheckbox.Root>
  );
}
