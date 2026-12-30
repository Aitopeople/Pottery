import * as React from "react";
import { cn } from "@/lib/utils";

export function Sidebar({ className, rail, side = "start", ...props }: React.ComponentProps<"aside"> & {
  rail?: boolean;
  side?: "start" | "end";
}) {
  return <aside data-slot="sidebar" data-rail={rail || undefined} className={cn("group/sidebar flex h-full max-w-full shrink-0 wrap-anywhere flex-col border-line bg-surface-subtle", rail ? "w-[5rem]" : "w-[15rem]", side === "start" ? "border-e" : "border-s", className)} {...props} />;
}

export function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex items-center gap-xs px-md py-md text-body-md font-semibold text-fg", className)} {...props} />;
}

export function SidebarContent({ className, ...props }: React.ComponentProps<"nav">) {
  return <nav data-slot="sidebar-content" className={cn("flex min-h-0 flex-1 flex-col gap-md overflow-y-auto px-sm py-xs", className)} {...props} />;
}

export function SidebarGroup({ label, labelClassName, className, children, ...props }: React.ComponentProps<"div"> & { label?: React.ReactNode; labelClassName?: string }) {
  return (
    <div data-slot="sidebar-group" className={cn("flex flex-col gap-2xs", className)} {...props}>
      {label != null && typeof label !== "boolean" && label !== "" && <div data-slot="sidebar-label" className={cn("px-sm pb-2xs text-label-sm font-semibold text-fg-subtle", labelClassName)}>{label}</div>}
      {children}
    </div>
  );
}

export function SidebarItem({ active, icon, children, className, ...props }: React.ComponentProps<"a"> & { active?: boolean; icon?: React.ReactNode }) {
  return (
    <a
      data-slot="sidebar-item"
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-control-md items-center gap-xs rounded-md px-sm py-2xs text-body-sm pointer-coarse:min-h-touch text-fg-subtle outline-hidden hover:bg-surface-muted hover:text-fg aria-[current=page]:bg-primary-subtle aria-[current=page]:font-medium aria-[current=page]:text-primary-fg " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        icon != null && "group-data-rail/sidebar:justify-center group-data-rail/sidebar:px-0",
        className,
      )}
      {...props}
    >
      {icon != null ? <><span aria-hidden className="inline-flex shrink-0">{icon}</span><span className="group-data-rail/sidebar:sr-only">{children}</span></> : children}
    </a>
  );
}

export function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("border-t border-line px-md py-sm", className)} {...props} />;
}
