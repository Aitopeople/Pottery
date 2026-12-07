import * as React from "react";
import { OTPField } from "@base-ui/react/otp-field";
import { cn } from "@/lib/utils";

export interface InputOTPProps extends Omit<React.ComponentProps<typeof OTPField.Root>, "className" | "children" | "length"> {
  length?: number;
  className?: string;
}

export function InputOTP({ length = 6, className, ...props }: InputOTPProps) {
  return (
    <OTPField.Root data-slot="input-otp" length={length} className={cn("cn-root", className)} {...props}>
      {Array.from({ length }, (_, i) => (
        <OTPField.Input key={i} className="cn-slot" aria-label={i === 0 ? undefined : i + 1 + "번째 자리"} />
      ))}
    </OTPField.Root>
  );
}
