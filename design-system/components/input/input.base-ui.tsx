import * as React from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "@/lib/utils";

export interface InputProps extends Omit<React.ComponentProps<typeof BaseInput>, "className"> {
  className?: string;
}

export function Input({ className, ...props }: InputProps) {
  return <BaseInput data-slot="input" className={cn("cn-root", className)} {...props} />;
}
