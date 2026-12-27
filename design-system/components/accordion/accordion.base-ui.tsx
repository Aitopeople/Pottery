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
  indicator?: React.ReactNode;
  unstyled?: boolean;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

export function AccordionTrigger({ className, children, indicator, unstyled, headingLevel = 3, ...props }: AccordionTriggerProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Base.Header render={<Heading />}>
      <Base.Trigger className={cn(!unstyled && "cn-trigger", className)} {...props}>
        {children}
        {indicator === undefined ? <svg className={unstyled ? undefined : "cn-icon"} width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg> : indicator}
      </Base.Trigger>
    </Base.Header>
  );
}

export function AccordionContent({ className, children, classNames, unstyled, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>> & {
  classNames?: Partial<Record<"panel" | "inner", string>>;
  unstyled?: boolean;
}) {
  return (
    <Base.Panel className={cn(!unstyled && "cn-panel", classNames?.panel)} {...props}>
      <div className={cn(!unstyled && "cn-inner", classNames?.inner, className)}>{children}</div>
    </Base.Panel>
  );
}
