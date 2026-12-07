import * as React from "react";
import { cn } from "@/lib/utils";

export interface EmptyProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function Empty({ title, description, icon, action, className }: EmptyProps) {
  return (
    <div data-slot="empty" className={cn("flex flex-col items-center gap-sm px-md py-xl text-center", className)}>
      {icon && <div className="flex size-(--spacing-2xl) items-center justify-center rounded-max bg-surface-muted text-fg-subtle">{icon}</div>}
      <p className="text-body-md font-semibold text-fg">{title}</p>
      {description && <p className="max-w-[24rem] text-body-sm text-fg-subtle">{description}</p>}
      {action && <div className="mt-xs">{action}</div>}
    </div>
  );
}
