import * as React from "react";
import { Accordion as Base } from "@base-ui/react/accordion";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Accordion({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return <Base.Root data-slot="accordion" className={cn("cn-root", className)} {...props} />;
}

export const AccordionItem = Base.Item;

export interface AccordionTriggerProps extends WithClass<React.ComponentProps<typeof Base.Trigger>> {
  /** Level of the heading around the trigger: pick the one that fits the page outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

export function AccordionTrigger({ className, children, headingLevel = 3, ...props }: AccordionTriggerProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Base.Header render={<Heading />}>
      <Base.Trigger className={cn("cn-trigger", className)} {...props}>
        {children}
        <svg className="cn-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Base.Trigger>
    </Base.Header>
  );
}

export function AccordionContent({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>>) {
  return (
    <Base.Panel className="cn-panel" {...props}>
      <div className={cn("cn-inner", className)}>{children}</div>
    </Base.Panel>
  );
}
