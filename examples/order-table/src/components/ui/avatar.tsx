import * as React from "react";
import { Avatar as Base } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

const sizes = { sm: "size-(--spacing-control-sm) text-label-sm", md: "size-(--spacing-control-md) text-body-sm", lg: "size-(--spacing-2xl) text-body-md" } as const;

export interface AvatarProps {
  name: string;
  src?: string;
  size?: keyof typeof sizes;
  className?: string;
}

const initials = (name: string) => name.trim().slice(0, /[가-힣]/.test(name) ? 2 : 1).toUpperCase();

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  return (
    <Base.Root data-slot="avatar" className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-max bg-surface-muted font-medium text-fg-subtle select-none", sizes[size], className)}>
      {src && <Base.Image src={src} alt={name} className="size-full object-cover" />}
      <Base.Fallback>{initials(name)}</Base.Fallback>
    </Base.Root>
  );
}
