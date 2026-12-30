import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Bubble, type BubbleProps } from "@/components/ui/bubble";
import { cn } from "@/lib/utils";

export interface MessageProps extends React.ComponentProps<"div"> {
  /** Optional shorthand for older conversation views. Explicit slots win. */
  from?: string;
  name?: string;
  time?: React.ReactNode;
  align?: "start" | "center" | "end";
  avatar?: React.ReactNode;
  header?: React.ReactNode;
  bubble?: false | Omit<BubbleProps, "children">;
  attachments?: React.ReactNode;
  sources?: React.ReactNode;
  actions?: React.ReactNode;
  classNames?: Partial<Record<"body" | "header" | "attachments" | "sources" | "actions", string>>;
}

export function Message({ from, name, time, align = from === "user" ? "end" : "start",
  avatar, header, bubble, children, attachments, sources, actions, className, classNames, ...props }: MessageProps) {
  const portrait = avatar === undefined && from === "assistant" && name ? <Avatar name={name} size="sm" decorative /> : avatar;
  const meta = header === undefined && (name || time != null)
    ? <>{name}{name && time != null && " · "}{time}</> : header;
  return (
    <div data-slot="message" data-align={align} className={cn("flex min-w-0 gap-sm", align === "end" && "flex-row-reverse", className)} {...props}>
      {portrait}
      <div className={cn("flex min-w-0 flex-1 flex-col gap-2xs", align === "end" && "items-end",
        align === "center" && "items-center", classNames?.body)}>
        {meta != null && meta !== false && <div className={cn("text-label-sm text-fg-subtle wrap-anywhere", classNames?.header)}>{meta}</div>}
        {bubble === false ? children : <Bubble from={from} align={align} {...bubble}>{children}</Bubble>}
        {attachments != null && <div data-slot="message-attachments" className={cn("max-w-full min-w-0", classNames?.attachments)}>{attachments}</div>}
        {sources != null && <div data-slot="message-sources" className={cn("max-w-full min-w-0 wrap-anywhere", classNames?.sources)}>{sources}</div>}
        {actions != null && <div className={cn("flex max-w-full flex-wrap gap-2xs", classNames?.actions)}>{actions}</div>}
      </div>
    </div>
  );
}
