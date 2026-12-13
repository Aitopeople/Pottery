import * as React from "react";
import { Collapsible as Base } from "@base-ui/react/collapsible";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Collapsible = Base.Root;

export function CollapsibleTrigger({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return (
    <Base.Trigger className={cn("group inline-flex min-h-(--spacing-lg) min-w-(--spacing-lg) items-center gap-xs rounded-sm text-body-sm font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-disabled:opacity-50", className)} {...props}>
      <svg className="text-fg-subtle transition-[rotate] duration-normal ease-out group-data-panel-open:rotate-90" width="14" height="14" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="m6 4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </Base.Trigger>
  );
}

export function CollapsibleContent({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>>) {
  return <Base.Panel className={cn("h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-normal ease-out data-ending-style:duration-fast data-ending-style:h-0 data-starting-style:h-0", className)} {...props} />;
}
