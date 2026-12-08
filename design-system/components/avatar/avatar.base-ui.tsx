import * as React from "react";
import { Avatar as Base } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

const sizes = { sm: "cn-sm", md: "cn-md", lg: "cn-lg" } as const;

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
      className={cn("cn-root", sizes[size], className)}
    >
      {src && <Base.Image src={src} alt="" className="cn-image" />}
      <Base.Fallback aria-hidden>{initials(name)}</Base.Fallback>
    </Base.Root>
  );
}
