import * as React from "react";
import { Avatar as Base } from "@base-ui/react/avatar";
import { cn } from "@/lib/utils";

const sizes = { sm: "cn-sm", md: "cn-md", lg: "cn-lg" } as const;

export interface AvatarProps {
  name: string;
  src?: string;
  size?: keyof typeof sizes;
  className?: string;
}

const initials = (name: string) => name.trim().slice(0, /[가-힣]/.test(name) ? 2 : 1).toUpperCase();

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  return (
    <Base.Root data-slot="avatar" className={cn("cn-root", sizes[size], className)}>
      {src && <Base.Image src={src} alt={name} className="cn-image" />}
      <Base.Fallback>{initials(name)}</Base.Fallback>
    </Base.Root>
  );
}
