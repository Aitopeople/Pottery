import * as React from "react";
import { cn } from "@/lib/utils";

export function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div data-slot="native-select" className="relative w-full">
      <select className={cn("h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg aria-invalid:border-danger-fg appearance-none pr-xl disabled:cursor-not-allowed disabled:bg-surface-muted", className)} {...props}>
        {children}
      </select>
      <svg className="pointer-events-none absolute top-1/2 right-sm -translate-y-1/2 text-fg-subtle" width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
