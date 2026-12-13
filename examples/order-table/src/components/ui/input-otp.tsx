import * as React from "react";
import { OTPField } from "@base-ui/react/otp-field";
import { cn } from "@/lib/utils";

// Slots after the first say which digit they are.
const defaultLabels = { slot: (position: number) => `Digit ${position}` };

export interface InputOTPProps extends Omit<React.ComponentProps<typeof OTPField.Root>, "className" | "children" | "length"> {
  length?: number;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

export function InputOTP({ length = 6, labels, className, ...props }: InputOTPProps) {
  const l = { ...defaultLabels, ...labels };
  return (
    <OTPField.Root data-slot="input-otp" length={length} className={cn("flex min-w-0 flex-wrap items-center gap-xs", className)} {...props}>
      {Array.from({ length }, (_, i) => (
        <OTPField.Input key={i} className="min-h-control-lg max-w-control-lg min-w-0 grow basis-[1.25ch] rounded-md border border-line-strong bg-surface text-center text-body-lg font-semibold text-fg focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg" aria-label={i === 0 ? undefined : l.slot(i + 1)} />
      ))}
    </OTPField.Root>
  );
}
