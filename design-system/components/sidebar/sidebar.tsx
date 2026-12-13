import * as React from "react";
import { cn } from "@/lib/utils";

export function Sidebar({ className, ...props }: React.ComponentProps<"aside">) {
  return <aside data-slot="sidebar" className={cn("flex h-full w-[15rem] max-w-full shrink-0 wrap-anywhere flex-col border-r border-line bg-surface-subtle", className)} {...props} />;
}

export function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex items-center gap-xs px-md py-md text-body-md font-semibold text-fg", className)} {...props} />;
}

export function SidebarContent({ className, ...props }: React.ComponentProps<"nav">) {
  return <nav className={cn("flex flex-1 flex-col gap-md overflow-y-auto px-sm py-xs", className)} {...props} />;
}

export function SidebarGroup({ label, className, children, ...props }: React.ComponentProps<"div"> & { label?: string }) {
  return (
    <div className={cn("flex flex-col gap-3xs", className)} {...props}>
      {label && <p className="px-sm pb-2xs text-label-sm font-semibold text-fg-subtle">{label}</p>}
      {children}
    </div>
  );
}

export function SidebarItem({ active, className, ...props }: React.ComponentProps<"a"> & { active?: boolean }) {
  return (
    <a
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-xs rounded-md px-sm py-xs text-body-sm text-fg-subtle outline-hidden hover:bg-surface-muted hover:text-fg aria-[current=page]:bg-primary-subtle aria-[current=page]:font-medium aria-[current=page]:text-primary-fg " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        className,
      )}
      {...props}
    />
  );
}

export function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("border-t border-line px-md py-sm", className)} {...props} />;
}
