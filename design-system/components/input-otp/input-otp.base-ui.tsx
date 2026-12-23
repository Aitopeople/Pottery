import * as React from "react";
import { OTPField } from "@base-ui/react/otp-field";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

// Slots after the first say which digit they are.
const defaultLabels = { slot: (position: number) => `Digit ${position}` };
const koreanLabels: typeof defaultLabels = { slot: (position) => `${position}번째 자리` };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface InputOTPProps extends Omit<React.ComponentProps<typeof OTPField.Root>, "className" | "children" | "length"> {
  length?: number;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

export function InputOTP({ length = 6, labels, className, ...props }: InputOTPProps) {
  const l = useLabels(allLabels, labels);
  return (
    <OTPField.Root data-slot="input-otp" length={length} className={cn("cn-root", className)} {...props}>
      {Array.from({ length }, (_, i) => (
        <OTPField.Input key={i} className="cn-slot" aria-label={i === 0 ? undefined : l.slot(i + 1)} />
      ))}
    </OTPField.Root>
  );
}
