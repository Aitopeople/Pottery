import type * as React from "react";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface AIExplanationProps {
  title: React.ReactNode;
  trigger: React.ReactNode;
  children?: React.ReactNode;
  sources?: React.ReactNode;
  guidance?: React.ReactNode;
  triggerProps?: Omit<React.ComponentProps<typeof PopoverTrigger>, "children" | "type">;
  contentProps?: Omit<React.ComponentProps<typeof PopoverContent>, "children">;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AIExplanation({ trigger, title, children, sources, guidance, triggerProps, contentProps, open, onOpenChange }: AIExplanationProps) {
  if (children == null && sources == null && guidance == null) return <>{trigger}</>;
  return <Popover open={open} onOpenChange={onOpenChange}>
    <PopoverTrigger {...triggerProps} type="button"
      className={state => cn("inline-flex min-h-(--spacing-lg) max-w-full items-center rounded-sm text-label-sm underline decoration-dotted underline-offset-4 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-focus", typeof triggerProps?.className === "function" ? triggerProps.className(state) : triggerProps?.className)}>
      {trigger}
    </PopoverTrigger>
    <PopoverContent {...contentProps}>
      <PopoverTitle>{title}</PopoverTitle>
      {children}
      {sources != null && <div data-slot="ai-sources" className="wrap-anywhere">{sources}</div>}
      {guidance != null && <div data-slot="ai-guidance" className="text-body-sm text-fg-subtle wrap-anywhere">{guidance}</div>}
    </PopoverContent>
  </Popover>;
}
