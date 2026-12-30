import { ChevronRight } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { Collapsible as Base } from "@base-ui/react/collapsible";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Collapsible = Base.Root;

export function CollapsibleTrigger({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return (
    <Base.Trigger className={cn("cn-trigger", className)} {...props}>
      <PotteryIcon name="right" glyph={ChevronRight} className="cn-icon" />
      {children}
    </Base.Trigger>
  );
}

export function CollapsibleContent({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Panel>>) {
  return <Base.Panel className={cn("cn-panel", className)} {...props} />;
}
