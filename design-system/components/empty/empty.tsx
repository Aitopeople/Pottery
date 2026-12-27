import * as React from "react";
import { layoutClass } from "@/lib/layout";
import { cn } from "@/lib/utils";

export interface EmptyProps {
  title: string;
  description?: string;
  /** Decorative: hidden from screen readers, so an emoji is not read aloud. */
  icon?: React.ReactNode;
  action?: React.ReactNode;
  /** Level of the title heading: pick the one that fits the page outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  textAlign?: "start" | "center" | "end" | "justify";
  align?: "start" | "center" | "end";
  classNames?: Partial<Record<"icon" | "title" | "description" | "action", string>>;
  className?: string;
}

export function Empty({ title, description, icon, action, headingLevel = 3, align, textAlign = align, classNames, className }: EmptyProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div data-slot="empty" className={cn("flex flex-col items-center gap-sm px-md py-xl text-center", layoutClass("align", align), layoutClass("text", textAlign), className)}>
      {icon && (
        <div aria-hidden className={cn("flex size-(--spacing-2xl) items-center justify-center rounded-max bg-surface-muted text-fg-subtle", classNames?.icon)}>
          {icon}
        </div>
      )}
      <Heading className={cn("text-body-md font-semibold text-fg", classNames?.title)}>{title}</Heading>
      {description && <p className={cn("max-w-[24rem] text-body-sm text-fg-subtle", classNames?.description)}>{description}</p>}
      {action && <div className={cn("mt-xs", classNames?.action)}>{action}</div>}
    </div>
  );
}
