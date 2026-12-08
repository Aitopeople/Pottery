import * as React from "react";
import { Avatar as Base } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

const sizes = { sm: "size-(--spacing-control-sm) text-label-sm", md: "size-(--spacing-control-md) text-body-sm", lg: "size-(--spacing-2xl) text-body-md" } as const;

export interface AvatarProps {
  name: string;
  src?: string;
  size?: keyof typeof sizes;
  /** Hide the avatar from screen readers when the name is already visible next to it (a list row, a message). */
  decorative?: boolean;
  className?: string;
}

const initials = (name: string) => name.trim().slice(0, /[가-힣]/.test(name) ? 2 : 1).toUpperCase();

/** Read as the full `name` (role="img"), whether the image or the initials show; never as the initials. */
export function Avatar({ name, src, size = "md", decorative, className }: AvatarProps) {
  return (
    <Base.Root
      data-slot="avatar"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-max bg-surface-muted font-medium text-fg-subtle select-none", sizes[size], className)}
    >
      {src && <Base.Image src={src} alt="" className="size-full object-cover" />}
      <Base.Fallback aria-hidden>{initials(name)}</Base.Fallback>
    </Base.Root>
  );
}
