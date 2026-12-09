import * as React from "react";
import { cn } from "@/lib/utils";

// Complete class strings only, so Tailwind can find them in the source.
const WIDTH = {
  default: "max-w-(--container-2xl)",
  wide: "max-w-none",
  full: "max-w-none px-0 lg:px-0",
} as const;

export interface PageShellProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** The page's one heading, rendered as its h1. */
  title: React.ReactNode;
  /** One line under the title. */
  description?: React.ReactNode;
  /** The header's end: the page's own actions. Wraps under the title when the page is narrow. */
  actions?: React.ReactNode;
  /** One row under the header for filters that change the whole page. */
  filters?: React.ReactNode;
  /** Navigation beside the content. Without it the page is one column. */
  sidebar?: React.ReactNode;
  /** The content's max width: `default` (container.2xl), `wide` (no max, with gutters) or `full` (edge to edge). */
  width?: keyof typeof WIDTH;
}

/**
 * The frame every page template starts from: header, filters row, content width, gutters and the space
 * between sections. A page passes content; it never adds layout classes here.
 */
export function PageShell({ title, description, actions, filters, sidebar, width = "default", className, children, ...props }: PageShellProps) {
  const main = (
    <div data-slot="page-shell-main" className={cn("mx-auto w-full px-(--layout-gutter-narrow) pt-(--layout-page-top) pb-(--layout-content-bottom) lg:px-(--layout-gutter)", WIDTH[width])}>
      <header data-slot="page-shell-header" className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex min-w-0 flex-col gap-2xs">
          <h1 className="text-heading-md font-semibold text-fg">{title}</h1>
          {description != null && <p className="text-body-sm text-fg-subtle">{description}</p>}
        </div>
        {actions != null && <div className="flex flex-wrap items-center gap-xs">{actions}</div>}
      </header>
      {filters != null && (
        <div data-slot="page-shell-filters" className="mt-lg flex flex-wrap items-center gap-sm">
          {filters}
        </div>
      )}
      <div data-slot="page-shell-content" className="mt-(--layout-section-gap) flex flex-col gap-(--layout-section-gap)">
        {children}
      </div>
    </div>
  );
  return (
    <div data-slot="page-shell" className={cn("min-h-full w-full", sidebar != null && "md:grid md:grid-cols-[auto_1fr]", className)} {...props}>
      {sidebar != null && <div data-slot="page-shell-sidebar">{sidebar}</div>}
      {main}
    </div>
  );
}
