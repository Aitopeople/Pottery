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
      <BaseNumberField.Group className={cn("inline-flex h-control-md max-w-full items-stretch align-top overflow-hidden rounded-md border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-offset-[-1px] focus-within:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-invalid:border-danger-fg", className)}>
        <BaseNumberField.Decrement className="flex aspect-square w-(--spacing-control-sm) max-w-1/3 self-center shrink-0 items-center justify-center text-fg-subtle hover:not-data-disabled:bg-surface-muted data-disabled:opacity-50 data-disabled:cursor-not-allowed" aria-label={l.decrement}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2.5 6h7" strokeLinecap="round" />
          </svg>
        </BaseNumberField.Decrement>
        <BaseNumberField.Input className="w-[4.5rem] min-w-0 grow border-x border-line bg-transparent text-center text-body-sm text-fg tabular-nums outline-hidden data-disabled:cursor-not-allowed data-disabled:text-fg-disabled" aria-label={ariaLabel} />
        <BaseNumberField.Increment className="flex aspect-square w-(--spacing-control-sm) max-w-1/3 self-center shrink-0 items-center justify-center text-fg-subtle hover:not-data-disabled:bg-surface-muted data-disabled:opacity-50 data-disabled:cursor-not-allowed" aria-label={l.increment}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2.5 6h7M6 2.5v7" strokeLinecap="round" />
          </svg>
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}
