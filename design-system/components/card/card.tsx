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
  /** Styles for the root and slots including titles and descriptions within the header. Individual slot props take precedence. */
  classNames?: Partial<Record<"root" | "header" | "content" | "footer" | "title" | "description", string>>;
  heightMode?: "content" | "stretch";
}

export function Card({ variant, heightMode, unstyled, classNames, className, children, ...props }: CardProps) {
  const surface = variant === undefined ? "rounded-lg border border-line bg-surface-raised [--surface-here:var(--color-surface-raised)] p-lg shadow-sm" : surfaces[variant];
  const root = cn(!unstyled && "flex min-w-0 flex-col gap-md text-fg", !unstyled && surface,
    heightMode === "content" && "self-start", heightMode === "stretch" && "self-stretch", classNames?.root, className);
  function styleSlots(nodes: React.ReactNode): React.ReactNode {
    return React.Children.map(nodes, child => {
      if (!React.isValidElement<{ className?: string; children?: React.ReactNode; unstyled?: boolean }>(child)) return child;
      const slot = child.type === CardHeader ? "header" : child.type === CardContent ? "content" :
        child.type === CardFooter ? "footer" : child.type === CardTitle ? "title" :
        child.type === CardDescription ? "description" : undefined;
      if (!slot && child.type !== React.Fragment) return child;
      if (!slot) return React.cloneElement(child, { children: styleSlots(child.props.children) });
      return React.cloneElement(child, {
        unstyled: child.props.unstyled ?? unstyled,
        className: cn(classNames?.[slot], child.props.className),
        ...(slot === "header" && { children: styleSlots(child.props.children) }),
      });
    });
  }
  const content = classNames || unstyled ? styleSlots(children) : children;
  return <div data-slot="card" data-variant={variant} className={root} {...props}>{content}</div>;
}

type SlotProps<T extends "div" | "p"> = React.ComponentProps<T> & { unstyled?: boolean };

export function CardHeader({ unstyled, className, ...props }: SlotProps<"div">) {
  return <div data-slot="card-header" className={cn(!unstyled && "flex flex-col gap-2xs", className)} {...props} />;
}

export interface CardTitleProps extends React.ComponentProps<"h3"> {
  /** Level of the title heading: pick the one that fits the page outline. */
  unstyled?: boolean;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

export function CardTitle({ headingLevel = 3, unstyled, className, ...props }: CardTitleProps) {
  const Heading = `h${headingLevel}` as const;
  return <Heading data-slot="card-title" className={cn(!unstyled && "text-section-title font-semibold break-keep wrap-anywhere", className)} {...props} />;
}

export function CardDescription({ unstyled, className, ...props }: SlotProps<"p">) {
  return <p data-slot="card-description" className={cn(!unstyled && "text-body-sm wrap-anywhere text-fg-subtle", className)} {...props} />;
}

export function CardContent({ unstyled, className, ...props }: SlotProps<"div">) {
  return <div data-slot="card-content" className={cn(!unstyled && "min-w-0 text-body-sm wrap-anywhere", className)} {...props} />;
}

export function CardFooter({ unstyled, className, ...props }: SlotProps<"div">) {
  return <div data-slot="card-footer" className={cn(!unstyled && "flex flex-wrap items-center justify-end gap-sm", className)} {...props} />;
}
