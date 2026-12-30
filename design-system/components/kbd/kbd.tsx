import * as React from "react";
import { cn } from "@/lib/utils";

type KeyVariant = "raised" | "subtle" | "plain";

export function Kbd({ className, variant = "raised", ...props }: React.ComponentProps<"kbd"> & { variant?: KeyVariant }) {
  return <kbd data-slot="kbd" className={cn("inline-flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-sm px-2xs font-mono text-label-sm text-fg",
    variant === "raised" && "border border-b-2 border-line-strong bg-surface-subtle",
    variant === "subtle" && "border border-line-subtle bg-surface text-fg-subtle", className)} {...props} />;
}

/** Visual hint only. The caller registers the actual shortcut. */
export function KbdShortcut({ keys, variant, className, ...props }: React.ComponentProps<"span"> & {
  keys: readonly string[];
  variant?: KeyVariant;
}) {
  return (
    <span data-slot="kbd-shortcut" className={cn("inline-flex items-center gap-2xs whitespace-nowrap", className)} {...props}>
      {keys.map((key, index) => <React.Fragment key={index}>{index > 0 && " "}<Kbd variant={variant}>{key}</Kbd></React.Fragment>)}
    </span>
  );
}
