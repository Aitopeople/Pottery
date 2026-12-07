import * as React from "react";
import { Collapsible as Base } from "@base-ui/react/collapsible";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Collapsible = Base.Root;

export function CollapsibleTrigger({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return (
    <Base.Trigger className={cn("cn-trigger", className)} {...props}>
      <svg className="cn-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="m6 4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </Base.Trigger>
  );
}

export function CollapsibleContent({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>>) {
  return <Base.Panel className={cn("cn-panel", className)} {...props} />;
}
