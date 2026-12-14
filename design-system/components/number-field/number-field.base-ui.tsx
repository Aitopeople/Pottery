import * as React from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { cn } from "@/lib/utils";

const defaultLabels = { decrement: "Decrease", increment: "Increase" };

export interface NumberFieldProps extends Omit<React.ComponentProps<typeof BaseNumberField.Root>, "className" | "children"> {
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  "aria-label"?: string;
}

export function NumberField({ labels, className, "aria-label": ariaLabel, ...props }: NumberFieldProps) {
  const l = { ...defaultLabels, ...labels };
  return (
    <BaseNumberField.Root data-slot="number-field" {...props}>
      <BaseNumberField.Group className={cn("cn-group", className)}>
        <BaseNumberField.Decrement className="cn-button" aria-label={l.decrement}>
          <svg className="size-icon-sm shrink-0" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2.5 6h7" strokeLinecap="round" />
          </svg>
        </BaseNumberField.Decrement>
        <BaseNumberField.Input className="cn-input" aria-label={ariaLabel} />
        <BaseNumberField.Increment className="cn-button" aria-label={l.increment}>
          <svg className="size-icon-sm shrink-0" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2.5 6h7M6 2.5v7" strokeLinecap="round" />
          </svg>
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}
