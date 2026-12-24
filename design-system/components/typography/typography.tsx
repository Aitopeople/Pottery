import * as React from "react";
import { cn } from "@/lib/utils";

const HEADING = {
  "display-xl": "text-display-xl text-balance font-display font-headline",
  "display-lg": "text-display-lg text-balance font-display font-headline",
  display: "text-display-md font-semibold", lg: "text-heading-lg font-semibold", md: "text-heading-md font-semibold", sm: "text-heading-sm font-semibold",
} as const;
const TEXT = { lg: "text-body-lg", md: "text-body-md", sm: "text-body-sm", label: "text-label-sm" } as const;
const TONE = { default: "text-fg", subtle: "text-fg-subtle", danger: "text-danger-fg", success: "text-success-fg" } as const;

export interface HeadingProps extends React.ComponentProps<"h2"> {
  level?: 1 | 2 | 3 | 4;
  size?: keyof typeof HEADING;
}

export function Heading({ level = 2, size = "md", className, ...props }: HeadingProps) {
  const Tag = ("h" + level) as "h2";
  return <Tag className={cn(HEADING[size], "text-fg", className)} {...props} />;
}

export interface TextProps extends React.ComponentProps<"p"> {
  size?: keyof typeof TEXT;
  tone?: keyof typeof TONE;
}

export function Text({ size = "md", tone = "default", className, ...props }: TextProps) {
  return <p className={cn(TEXT[size], TONE[tone], className)} {...props} />;
}

export function Code({ className, ...props }: React.ComponentProps<"code">) {
  return <code className={cn("rounded-sm bg-surface-muted px-2xs font-mono", className)} {...props} />;
}
