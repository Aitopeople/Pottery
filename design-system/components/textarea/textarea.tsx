import * as React from "react";
import { cn, isComposing } from "@/lib/utils";

export function Textarea({ className, onKeyDown, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn("min-h-[5rem] w-full min-w-0 rounded-md border border-line-strong bg-surface [&[readonly]:enabled]:bg-surface-subtle [&[readonly]:enabled]:border-dashed px-sm text-body-sm pointer-coarse:text-entry text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg aria-[invalid=true]:border-danger-fg py-xs disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-disabled", className)}
      // A message box that sends on Enter must not send while a Korean (or any IME) composition is
      // open: the Enter that commits the last syllable does not reach the handler passed here.
      onKeyDown={(event) => {
        if (event.key === "Enter" && isComposing(event)) return;
        onKeyDown?.(event);
      }}
      {...props}
    />
  );
}
