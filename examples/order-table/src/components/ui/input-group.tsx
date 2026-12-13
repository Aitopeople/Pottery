import * as React from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "@/lib/utils";

export function InputGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="input-group" className={cn("group/input-group flex min-h-control-md w-full min-w-0 items-center rounded-md border border-line-strong bg-surface text-body-sm text-fg focus-within:outline-2 focus-within:outline-offset-[-1px] focus-within:outline-focus has-data-disabled:cursor-not-allowed has-data-disabled:bg-surface-muted has-data-invalid:border-danger-fg has-aria-invalid:border-danger-fg", className)} {...props} />;
}

export function InputGroupAddon({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="input-group-addon" className={cn("flex max-w-full items-center wrap-anywhere px-sm text-fg-subtle group-has-data-disabled/input-group:text-fg-disabled", className)} {...props} />;
}

export function InputGroupInput({ className, ...props }: Omit<React.ComponentProps<typeof BaseInput>, "className"> & { className?: string }) {
  return <BaseInput className={cn("min-w-0 flex-1 self-stretch bg-transparent px-sm outline-hidden placeholder:text-fg-subtle data-disabled:cursor-not-allowed data-disabled:text-fg-disabled", className)} {...props} />;
}
