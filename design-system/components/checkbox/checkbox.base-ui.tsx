import { Minus, Check } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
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
              <PotteryIcon name="subtract" glyph={Minus} size="sm" unstyled={unstyled} className={cn(!unstyled && "cn-icon", classNames?.icon)} />
            ) : (
              <PotteryIcon name="check" glyph={Check} size="sm" unstyled={unstyled} className={cn(!unstyled && "cn-icon", classNames?.icon)} />
            )}
          </span>
        )}
      />
    </BaseCheckbox.Root>
  );
}
