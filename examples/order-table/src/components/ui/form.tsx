import * as React from "react";
import { Form as BaseForm } from "@base-ui/react/form";
import { cn } from "@/lib/utils";

export function Form({ className, ...props }: Omit<React.ComponentProps<typeof BaseForm>, "className"> & { className?: string }) {
  return <BaseForm data-slot="form" className={cn("flex flex-col gap-lg", className)} {...props} />;
}
