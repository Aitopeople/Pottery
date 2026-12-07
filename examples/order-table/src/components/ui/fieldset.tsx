import * as React from "react";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Fieldset({ className, ...props }: WithClass<React.ComponentProps<typeof BaseFieldset.Root>>) {
  return <BaseFieldset.Root data-slot="fieldset" className={cn("flex flex-col gap-md rounded-lg border border-line p-md", className)} {...props} />;
}

export function FieldsetLegend({ className, ...props }: WithClass<React.ComponentProps<typeof BaseFieldset.Legend>>) {
  return <BaseFieldset.Legend className={cn("px-2xs text-body-md font-semibold text-fg", className)} {...props} />;
}
