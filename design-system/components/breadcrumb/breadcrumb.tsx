import * as React from "react";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const text = { en: { name: "Breadcrumb" }, ko: { name: "현재 위치" } };

export function Breadcrumb({ className, children, ...props }: React.ComponentProps<"nav">) {
  const { name } = useLabels(text);
  const items = React.Children.toArray(children);
  return (
    <nav aria-label={name} data-slot="breadcrumb" className={className} {...props}>
      <ol className="flex flex-wrap items-center gap-xs text-body-sm text-fg-subtle">
        {items.map((child, i) => (
          <React.Fragment key={i}>
            {child}
            {i < items.length - 1 && (
              <li aria-hidden className="text-fg-disabled">
                /
              </li>
            )}
          </React.Fragment>
        ))}
      </ol>
    </nav>
  );
}

export function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li className={cn("inline-flex items-center", className)} {...props} />;
}

export function BreadcrumbLink({ className, ...props }: React.ComponentProps<"a">) {
  return <a className={cn("inline-flex min-h-(--spacing-lg) min-w-(--spacing-lg) items-center justify-center rounded-sm wrap-anywhere hover:text-fg hover:underline " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", className)} {...props} />;
}

export function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return <span aria-current="page" className={cn("font-medium text-fg", className)} {...props} />;
}
