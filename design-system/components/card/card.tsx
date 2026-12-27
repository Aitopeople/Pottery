import * as React from "react";
import { cn } from "@/lib/utils";

const surfaces = {
  flat: "",
  filled: "rounded-lg bg-surface-subtle [--surface-here:var(--color-surface-subtle)] p-lg forced-colors:border forced-colors:border-current",
  outlined: "rounded-lg border border-line bg-surface-raised [--surface-here:var(--color-surface-raised)] p-lg",
  elevated: "rounded-lg bg-surface-floating [--surface-here:var(--color-surface-floating)] p-lg shadow-drag border border-transparent forced-colors:border-current",
} as const;

export interface CardGroupProps extends React.ComponentProps<"div"> {
  /** Use compare for peer values, footer for a shared action line, independent for natural height. */
  align?: "independent" | "footer" | "compare";
  /** Maximum columns. The group's available width determines when they fit. */
  columns?: 2 | 3 | 4;
}

// Each visual row has its own four tracks. No placeholder nodes, measured heights or reordered DOM.
// Anchor gaps to the start of a present track. WebKit can discard trailing margins beside an
// empty subgrid track on first paint, then add them back after the first interaction.
const compare = [
  "@min-[34rem]/cards:gap-y-0 @min-[34rem]/cards:-mt-md",
  "@min-[34rem]/cards:[&>[data-slot=card]]:mt-md",
  "@min-[34rem]/cards:[&>[data-slot=card]]:grid @min-[34rem]/cards:[&>[data-slot=card]]:grid-cols-1",
  "@min-[34rem]/cards:[&>[data-slot=card]]:row-span-4 @min-[34rem]/cards:[&>[data-slot=card]]:grid-rows-subgrid",
  "@min-[34rem]/cards:[&>[data-slot=card]]:gap-y-0",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-header]]:row-[1/3]",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-header]]:grid",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-header]]:grid-rows-subgrid",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-header]]:gap-y-0",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]]:row-start-2 @min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]]:self-start",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]:not(:first-child)]:mt-2xs",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-content]]:row-start-3",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-footer]]:row-start-4",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-content]:not(:first-child)]:mt-md",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-footer]]:self-end",
  "@min-[34rem]/cards:[&>[data-slot=card]>[data-slot=card-footer]:not(:first-child)]:mt-md",
];

export function CardGroup({ align = "independent", columns = 3, children, className, ...props }: CardGroupProps) {
  return (
    <div data-slot="card-group" className={cn("@container/cards min-w-0 flow-root", className)} {...props}>
      <div data-card-align={align} className={cn(
        "grid grid-cols-1 gap-md @min-[34rem]/cards:grid-cols-2",
        columns >= 3 && "@min-[52rem]/cards:grid-cols-3",
        columns === 4 && "@min-[70rem]/cards:grid-cols-4",
        align === "independent" && "items-start",
        align === "footer" && "[&>[data-slot=card]>[data-slot=card-footer]]:mt-auto",
        align === "compare" && compare,
      )}>
        {children}
      </div>
    </div>
  );
}

export interface CardProps extends React.ComponentProps<"div"> {
  /** Omit to retain the original framed card with a small shadow. */
  variant?: keyof typeof surfaces;
  unstyled?: boolean;
  /** Styles for the root and immediate slots. Individual slot props take precedence. */
  classNames?: Partial<Record<"root" | "header" | "content" | "footer" | "title" | "description", string>>;
  heightMode?: "content" | "stretch";
}

export function Card({ variant, heightMode, unstyled, classNames, className, children, ...props }: CardProps) {
  const surface = variant === undefined ? "rounded-lg border border-line bg-surface-raised [--surface-here:var(--color-surface-raised)] p-lg shadow-sm" : surfaces[variant];
  const root = cn(!unstyled && "flex min-w-0 flex-col gap-md text-fg", !unstyled && surface,
    heightMode === "content" && "self-start", heightMode === "stretch" && "self-stretch", classNames?.root, className);
  const content = !classNames ? children : React.Children.map(children, child => {
    if (!React.isValidElement<{ className?: string }>(child)) return child;
    const style = child.type === CardHeader ? classNames.header : child.type === CardContent ? classNames.content :
      child.type === CardFooter ? classNames.footer : child.type === CardTitle ? classNames.title :
      child.type === CardDescription ? classNames.description : undefined;
    return style ? React.cloneElement(child, { className: cn(style, child.props.className) }) : child;
  });
  return <div data-slot="card" data-variant={variant} className={root} {...props}>{content}</div>;
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex flex-col gap-2xs", className)} {...props} />;
}

export interface CardTitleProps extends React.ComponentProps<"h3"> {
  /** Level of the title heading: pick the one that fits the page outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

export function CardTitle({ headingLevel = 3, className, ...props }: CardTitleProps) {
  const Heading = `h${headingLevel}` as const;
  return <Heading data-slot="card-title" className={cn("text-section-title font-semibold break-keep wrap-anywhere", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("text-body-sm wrap-anywhere text-fg-subtle", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("min-w-0 text-body-sm wrap-anywhere", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex flex-wrap items-center justify-end gap-sm", className)} {...props} />;
}
