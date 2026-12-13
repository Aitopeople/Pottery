import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Bubble } from "@/components/ui/bubble";
import { cn } from "@/lib/utils";

export interface MessageProps {
  from: "user" | "assistant";
  name: string;
  time?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function Message({ from, name, time, children, actions, className }: MessageProps) {
  const mine = from === "user";
  return (
    <div data-slot="message" className={cn("flex gap-sm", mine && "flex-row-reverse", className)}>
      {!mine && <Avatar name={name} size="sm" decorative />}
      <div className={cn("flex min-w-0 flex-1 flex-col gap-2xs", mine && "items-end")}>
        <span className="text-label-sm text-fg-subtle">
          {name}
          {time && " · " + time}
        </span>
        <Bubble from={from}>{children}</Bubble>
        {actions && <div className="flex max-w-full flex-wrap gap-2xs">{actions}</div>}
      </div>
    </div>
  );
}
