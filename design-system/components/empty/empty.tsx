import * as React from "react";
import { cn } from "@/lib/utils";

export interface EmptyProps {
  title: string;
  description?: string;
  /** Decorative: hidden from screen readers, so an emoji is not read aloud. */
  icon?: React.ReactNode;
  action?: React.ReactNode;
  /** Level of the title heading: pick the one that fits the page outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

export function Empty({ title, description, icon, action, headingLevel = 3, className }: EmptyProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div data-slot="empty" className={cn("flex flex-col items-center gap-sm px-md py-xl text-center", className)}>
      {icon && (
        <div aria-hidden className="flex size-(--spacing-2xl) items-center justify-center rounded-max bg-surface-muted text-fg-subtle">
          {icon}
        </div>
      )}
      <Heading className="text-body-md font-semibold text-fg">{title}</Heading>
      {description && <p className="max-w-[24rem] text-body-sm text-fg-subtle">{description}</p>}
      {action && <div className="mt-xs">{action}</div>}
    </div>
  );
}
