import * as React from "react";
import { Accordion as Base } from "@base-ui/react/accordion";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Accordion({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return <Base.Root data-slot="accordion" className={cn("w-full divide-y divide-line border-y border-line", className)} {...props} />;
}

export const AccordionItem = Base.Item;

export function AccordionTrigger({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return (
    <Base.Header>
      <Base.Trigger className={cn("group flex w-full items-center justify-between gap-sm py-md text-left text-body-md font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-disabled:opacity-50", className)} {...props}>
        {children}
        <svg className="shrink-0 text-fg-subtle transition-transform group-data-panel-open:rotate-180" width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Base.Trigger>
    </Base.Header>
  );
}

export function AccordionContent({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>>) {
  return (
    <Base.Panel className="h-(--accordion-panel-height) overflow-hidden text-body-sm text-fg-subtle transition-[height] data-ending-style:h-0 data-starting-style:h-0" {...props}>
      <div className={cn("pb-md", className)}>{children}</div>
    </Base.Panel>
  );
}
