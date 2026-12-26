import * as React from "react";
import { cn } from "@/lib/utils";
import { useFormat } from "@/components/ui/pottery-provider";

export interface MarkerProps extends React.ComponentProps<"a"> {
  index: number;
  title?: string;
}

/** `autoFocus` works too: React only auto-focuses form controls, so Marker focuses the link itself on mount. */
export function Marker({ index, title, className, autoFocus, ref, ...props }: MarkerProps) {
  const f = useFormat();
  const own = React.useRef<HTMLAnchorElement | null>(null);
  React.useEffect(() => {
    if (autoFocus) own.current?.focus();
  }, [autoFocus]);
  return (
    <a
      ref={(el) => {
        own.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      data-slot="marker"
      title={title}
      aria-label={f.text({ en: "Source ", ko: "출처 " }) + index + (title ? ": " + title : "")}
      className={cn("mx-3xs inline-flex min-h-(--spacing-lg) min-w-(--spacing-lg) -translate-y-px items-center justify-center rounded-max bg-primary-subtle px-3xs align-middle text-label-sm font-semibold text-primary-fg no-underline hover:bg-primary hover:text-on-primary " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", className)}
      {...props}
    >
      {index}
    </a>
  );
}
