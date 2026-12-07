import * as React from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "@/lib/utils";

export function InputGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="input-group" className={cn("cn-root", className)} {...props} />;
}

export function InputGroupAddon({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="input-group-addon" className={cn("cn-addon", className)} {...props} />;
}

export function InputGroupInput({ className, ...props }: Omit<React.ComponentProps<typeof BaseInput>, "className"> & { className?: string }) {
  return <BaseInput className={cn("cn-input", className)} {...props} />;
}
