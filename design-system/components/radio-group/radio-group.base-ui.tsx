import * as React from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@/lib/utils";

export function RadioGroup({ className, ...props }: Omit<React.ComponentProps<typeof BaseRadioGroup>, "className"> & { className?: string }) {
  return <BaseRadioGroup data-slot="radio-group" className={cn("cn-group", className)} {...props} />;
}

export interface RadioGroupItemProps extends Omit<React.ComponentProps<typeof Radio.Root>, "className" | "children"> {
  children?: React.ReactNode;
  className?: string;
}

export function RadioGroupItem({ children, className, ...props }: RadioGroupItemProps) {
  return (
    <label className={cn("cn-label", className)}>
      <Radio.Root className="cn-radio" {...props}>
        <Radio.Indicator className="cn-indicator" />
      </Radio.Root>
      {children}
    </label>
  );
}
