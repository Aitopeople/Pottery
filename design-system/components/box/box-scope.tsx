import type * as React from "react";
import { cn } from "@/lib/utils";

export interface LayoutScopeProps extends React.ComponentProps<"div"> {
  density?: "compact" | "regular" | "spacious";
  surface?: "default" | "subtle" | "raised";
}

const surfaces = {default: "bg-surface", subtle: "bg-surface-subtle", raised: "bg-surface-raised"};
const sizes = {compact: "var(--spacing-control-sm)", regular: "2.25rem", spacious: "var(--spacing-control-lg)"};

/** Scope the medium control token to this DOM subtree. Leave small, large and touch targets intact. */
export function LayoutScope({ density, surface, className, style, ...props }: LayoutScopeProps) {
  return <div {...props} data-slot="layout-scope" data-control-density={density}
    className={cn(surface && surfaces[surface], className)}
    style={density ? { "--spacing-control-md": sizes[density], ...style } as React.CSSProperties : style} />;
}
