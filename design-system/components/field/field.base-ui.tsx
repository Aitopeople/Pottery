import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Field({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Root>>) {
  return <BaseField.Root data-slot="field" className={cn("cn-root", className)} {...props} />;
}

export function FieldLabel({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Label>>) {
  return <BaseField.Label className={cn("cn-label", className)} {...props} />;
}

export function FieldControl({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Control>>) {
  return <BaseField.Control className={cn("cn-control", className)} {...props} />;
}

export function FieldDescription({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Description>>) {
  return <BaseField.Description className={cn("cn-description", className)} {...props} />;
}

export function FieldError({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Error>>) {
  return <BaseField.Error className={cn("cn-error", className)} {...props} />;
}
