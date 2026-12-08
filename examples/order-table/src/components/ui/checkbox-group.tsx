import * as React from "react";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { Checkbox, type CheckboxProps } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

const NameContext = React.createContext<string | undefined>(undefined);

export interface CheckboxGroupProps extends Omit<React.ComponentProps<typeof BaseCheckboxGroup>, "className"> {
  /** Form field name: each checked item submits its `value` under it, like `<input type="checkbox" name>`. */
  name?: string;
  className?: string;
}

export function CheckboxGroup({ className, name, ...props }: CheckboxGroupProps) {
  return (
    <NameContext.Provider value={name}>
      <BaseCheckboxGroup data-slot="checkbox-group" className={cn("flex flex-col gap-xs", className)} {...props} />
    </NameContext.Provider>
  );
}

export interface CheckboxGroupItemProps extends Omit<CheckboxProps, "name" | "value" | "children" | "className"> {
  value: string;
  children: React.ReactNode;
  /** Classes for the item's label row. */
  className?: string;
}

export function CheckboxGroupItem({ value, children, className, ...props }: CheckboxGroupItemProps) {
  const name = React.useContext(NameContext);
  return (
    <label className={cn("flex items-center gap-xs text-body-sm text-fg", className)}>
      <Checkbox name={name} value={value} {...props} />
      {children}
    </label>
  );
}
