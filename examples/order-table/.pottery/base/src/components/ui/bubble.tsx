import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  user: "ml-auto rounded-br-sm bg-primary text-on-primary",
  assistant: "rounded-bl-sm bg-surface-muted text-fg",
} as const;

export interface BubbleProps extends React.ComponentProps<"div"> {
  from?: keyof typeof tones;
}

export function Bubble({ from = "assistant", className, ...props }: BubbleProps) {
  return <div data-slot="bubble" data-from={from} className={cn("w-fit max-w-[80%] rounded-xl px-md py-sm text-body-sm whitespace-pre-wrap wrap-anywhere", tones[from], className)} {...props} />;
}
