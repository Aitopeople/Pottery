import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * The theme's title font and spacing. Without them `revert-layer` leaves the title as the product's own `h1` rules or
 * the text around it have it, and `:where` lets a font class in `className` win.
 */
const DISPLAY = "font-title [:where(&)]:font-(family-name:--font-display,revert-layer) [:where(&)]:tracking-(--tracking-display,revert-layer)";
const HEADING = {
  "display-xl": `text-display-xl text-balance ${DISPLAY}`,
  "display-lg": `text-display-lg text-balance ${DISPLAY}`,
  display: `text-display-md ${DISPLAY}`, lg: "text-heading-lg font-semibold", md: "text-heading-md font-semibold", sm: "text-heading-sm font-semibold",
} as const;
const TEXT = { lg: "text-body-lg", md: "text-body-md", sm: "text-body-sm", label: "text-label-sm" } as const;
const TONE = { default: "text-fg", subtle: "text-fg-subtle", danger: "text-danger-fg", success: "text-success-fg" } as const;

export interface HeadingProps extends React.ComponentProps<"h2"> {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  unstyled?: boolean;
  size?: keyof typeof HEADING;
}

export function Heading({ level = 2, size = "md", unstyled, className, ...props }: HeadingProps) {
  const Tag = ("h" + level) as "h2";
  return <Tag className={cn(!unstyled && [HEADING[size], "text-fg"], className)} {...props} />;
}

export interface TextProps extends React.ComponentProps<"p"> {
  unstyled?: boolean;
  size?: keyof typeof TEXT;
  tone?: keyof typeof TONE;
}

export function Text({ size = "md", tone = "default", unstyled, className, ...props }: TextProps) {
  return <p className={cn(!unstyled && [TEXT[size], TONE[tone]], className)} {...props} />;
}

export function Code({ className, ...props }: React.ComponentProps<"code">) {
  return <code className={cn("rounded-sm bg-surface-muted px-2xs font-mono", className)} {...props} />;
}
