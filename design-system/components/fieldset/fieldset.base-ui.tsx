import * as React from "react";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export type FieldsetProps = WithClass<React.ComponentProps<typeof BaseFieldset.Root>> & {
  variant?: "plain" | "outlined";
};

export function Fieldset({ variant = "outlined", className, ...props }: FieldsetProps) {
  return <BaseFieldset.Root data-slot="fieldset" data-variant={variant} className={cn("cn-root", variant === "outlined" && "cn-outlined", className)} {...props} />;
}

export function FieldsetLegend({ className, ...props }: WithClass<React.ComponentProps<typeof BaseFieldset.Legend>>) {
  return <BaseFieldset.Legend className={cn("cn-legend", className)} {...props} />;
}
