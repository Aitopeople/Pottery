import * as React from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@/lib/utils";

export function RadioGroup({ className, ...props }: Omit<React.ComponentProps<typeof BaseRadioGroup>, "className"> & { className?: string }) {
  return <BaseRadioGroup data-slot="radio-group" className={cn("flex flex-col gap-xs", className)} {...props} />;
}

export interface RadioGroupItemProps extends Omit<React.ComponentProps<typeof Radio.Root>, "className" | "children"> {
  children?: React.ReactNode;
  className?: string;
}

export function RadioGroupItem({ children, className, ...props }: RadioGroupItemProps) {
  return (
    <label className={cn("flex items-center gap-xs text-body-sm text-fg", className)}>
      <Radio.Root className="flex size-[1.125rem] items-center justify-center rounded-max border border-line-strong bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-checked:border-primary data-disabled:opacity-50 data-invalid:border-danger-fg" {...props}>
        <Radio.Indicator className="size-[0.5rem] rounded-max bg-primary data-unchecked:hidden" />
      </Radio.Root>
      {children}
    </label>
  );
}
