import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  primary: "bg-primary text-on-primary",
  muted: "bg-surface-muted text-fg",
  plain: "text-fg",
} as const;

export interface BubbleProps extends React.ComponentProps<"div"> {
  from?: string;
  align?: "start" | "center" | "end";
  tone?: keyof typeof tones;
  corner?: "start" | "end" | "none";
  unstyled?: boolean;
}

export function Bubble({ from, align = from === "user" ? "end" : "start", tone = from === "user" ? "primary" : "muted",
  corner = align === "center" ? "none" : align, unstyled, className, ...props }: BubbleProps) {
  return <div data-slot="bubble" data-from={from} data-align={align}
    className={cn(!unstyled && ["w-fit max-w-[80%] rounded-xl px-md py-sm text-body-sm whitespace-pre-wrap wrap-anywhere",
      tones[tone], corner === "end" && "rounded-ee-sm", corner === "start" && "rounded-es-sm"],
    align === "end" && "ms-auto", align === "center" && "mx-auto", className)} {...props} />;
}
