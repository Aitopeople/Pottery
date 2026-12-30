import type * as React from "react";
import { cn } from "@/lib/utils";

export function linkStyle(className?: string) {
  return cn("text-primary-fg underline underline-offset-2 wrap-anywhere hover:decoration-2 focus-visible:outline-2 focus-visible:outline-focus", className);
}

export function Link({ className, unstyled, ...props }: React.ComponentProps<"a"> & { href: string; unstyled?: boolean }) {
  return <a data-slot="link" {...props} className={unstyled ? className : linkStyle(className)} />;
}
