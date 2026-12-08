import * as React from "react";
import { cn } from "@/lib/utils";

const sizes = { sm: "size-(--spacing-md)", md: "size-(--spacing-lg)", lg: "size-(--spacing-xl)" } as const;

export interface SpinnerProps {
  size?: keyof typeof sizes;
  label?: string;
  className?: string;
}

export function Spinner({ size = "md", label = "Loading", className }: SpinnerProps) {
  return (
    <span role="status" data-slot="spinner" className={cn("inline-flex", className)}>
      <svg className={cn("animate-spin text-primary motion-reduce:animate-none", sizes[size])} viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
