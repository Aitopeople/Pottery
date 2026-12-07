import * as React from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { cn } from "@/lib/utils";

export interface NumberFieldProps extends Omit<React.ComponentProps<typeof BaseNumberField.Root>, "className" | "children"> {
  className?: string;
  "aria-label"?: string;
}

export function NumberField({ className, "aria-label": ariaLabel, ...props }: NumberFieldProps) {
  return (
    <BaseNumberField.Root data-slot="number-field" {...props}>
      <BaseNumberField.Group className={cn("cn-group", className)}>
        <BaseNumberField.Decrement className="cn-button" aria-label="줄이기">
          −
        </BaseNumberField.Decrement>
        <BaseNumberField.Input className="cn-input" aria-label={ariaLabel} />
        <BaseNumberField.Increment className="cn-button" aria-label="늘리기">
          +
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}
