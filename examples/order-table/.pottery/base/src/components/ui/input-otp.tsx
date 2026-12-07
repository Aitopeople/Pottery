import * as React from "react";
import { OTPField } from "@base-ui/react/otp-field";
import { cn } from "@/lib/utils";

export interface InputOTPProps extends Omit<React.ComponentProps<typeof OTPField.Root>, "className" | "children" | "length"> {
  length?: number;
  className?: string;
}

export function InputOTP({ length = 6, className, ...props }: InputOTPProps) {
  return (
    <OTPField.Root data-slot="input-otp" length={length} className={cn("flex items-center gap-xs", className)} {...props}>
      {Array.from({ length }, (_, i) => (
        <OTPField.Input key={i} className="size-(--spacing-control-lg) rounded-md border border-line-strong bg-surface text-center text-body-lg font-semibold text-fg focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus" aria-label={i === 0 ? undefined : i + 1 + "번째 자리"} />
      ))}
    </OTPField.Root>
  );
}
