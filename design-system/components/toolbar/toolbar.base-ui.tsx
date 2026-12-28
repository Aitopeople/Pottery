import * as React from "react";
import { Toolbar as Base } from "@base-ui/react/toolbar";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export function Toolbar({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return <Base.Root data-slot="toolbar" className={cn("cn-root", className)} {...props} />;
}

export function ToolbarButton({ className, autoFocus, ref, ...props }: WithClass<React.ComponentProps<typeof Base.Button>>) {
  const button = React.useRef<HTMLButtonElement | null>(null);
  const attach = React.useCallback((node: HTMLButtonElement | null) => {
    button.current = node;
    if (typeof ref === "function") return ref(node);
    if (ref) ref.current = node;
  }, [ref]);
  // Native autofocus runs before the toolbar registers its roving focus indices.
  const initialFocus = React.useRef(autoFocus);
  React.useEffect(() => {
    const node = button.current;
    if (!node || !initialFocus.current) return;
    const active = node.ownerDocument.activeElement;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled && node.isConnected && node.ownerDocument.activeElement === active) node.focus();
    });
    return () => { cancelled = true; };
  }, []);
  return <Base.Button ref={attach} className={cn("cn-button", className)} {...props} />;
}

export function ToolbarGroup({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Group>>) {
  return <Base.Group className={cn("cn-group", className)} {...props} />;
}

export function ToolbarSeparator({ className }: { className?: string }) {
  return <Base.Separator className={cn("cn-separator", className)} />;
}
