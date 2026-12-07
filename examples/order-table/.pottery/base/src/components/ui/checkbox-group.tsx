import * as React from "react";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export function CheckboxGroup({ className, ...props }: Omit<React.ComponentProps<typeof BaseCheckboxGroup>, "className"> & { className?: string }) {
  return <BaseCheckboxGroup data-slot="checkbox-group" className={cn("flex flex-col gap-xs", className)} {...props} />;
}

export function CheckboxGroupItem({ value, children, disabled }: { value: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-xs text-body-sm text-fg">
      <Checkbox name={value} value={value} disabled={disabled} />
      {children}
    </label>
  );
}
