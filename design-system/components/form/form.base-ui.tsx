import * as React from "react";
import { Form as BaseForm } from "@base-ui/react/form";
import { cn } from "@/lib/utils";

export function Form({ className, pending, onSubmitCapture, ...props }: Omit<React.ComponentProps<typeof BaseForm>, "className"> & { className?: string; pending?: boolean }) {
  return <BaseForm data-slot="form" className={cn("cn-root", className)} {...props} aria-busy={pending ?? props["aria-busy"]}
    onSubmitCapture={pending ? event => { event.preventDefault(); event.stopPropagation(); } : onSubmitCapture} />;
}
