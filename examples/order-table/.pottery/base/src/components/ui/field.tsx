import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Field({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Root>>) {
  return <BaseField.Root data-slot="field" className={cn("flex flex-col gap-2xs", className)} {...props} />;
}

export function FieldLabel({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Label>>) {
  return <BaseField.Label className={cn("text-body-sm font-medium text-fg", className)} {...props} />;
}

export function FieldControl({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Control>>) {
  return <BaseField.Control className={cn("h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg", className)} {...props} />;
}

export function FieldDescription({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Description>>) {
  return <BaseField.Description className={cn("text-label-sm text-fg-subtle", className)} {...props} />;
}

export function FieldError({ className, ...props }: WithClass<React.ComponentProps<typeof BaseField.Error>>) {
  return <BaseField.Error className={cn("text-label-sm text-danger-fg", className)} {...props} />;
}
