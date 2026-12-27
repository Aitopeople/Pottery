import * as React from "react";
import { Field } from "@base-ui/react/field";
import { cn } from "@/lib/utils";

export function NativeSelect({ unstyled, classNames, className, children, ...props }: React.ComponentProps<"select"> & {
  unstyled?: boolean;
  classNames?: Partial<Record<"root" | "control" | "icon", string>>;
}) {
  // Field.Control takes the label, help text, error and disabled state of a Field around it. Its types are an input's.
  const control = props as unknown as React.ComponentProps<typeof Field.Control>;
  return (
    <div data-slot="native-select" className={cn(!unstyled && "relative w-full", classNames?.root, className)}>
      <Field.Control
        render={<select>{children}</select>}
        className={cn(!unstyled && "h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg aria-invalid:border-danger-fg appearance-none pr-xl disabled:cursor-not-allowed disabled:bg-surface-muted", classNames?.control)}
        {...control}
        // A name passed here wins over the Field's label.
        {...(props["aria-label"] ? { "aria-labelledby": props["aria-labelledby"] } : undefined)}
      />
      {(!unstyled || classNames?.icon) && <svg className={cn(!unstyled && "pointer-events-none absolute top-1/2 right-sm -translate-y-1/2 text-fg-subtle", classNames?.icon)} width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>}
    </div>
  );
}
