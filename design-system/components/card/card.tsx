import * as React from "react";
import { hasPairedGap, layoutClass, trackSpacing } from "@/lib/layout";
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
  gridClassName?: string;
  /** Omit automatic tracks entirely when owning the grid. */
  autoColumns?: boolean;
  columns?: 1 | 2 | 3 | 4;
}

// Each visual row has its own four tracks. No placeholder nodes, measured heights or reordered DOM.
// Anchor gaps to the start of a present track. WebKit can discard trailing margins beside an
// empty subgrid track on first paint, then add them back after the first interaction.
// Mixed unstyled groups keep native grid flow. On a subgrid the slot margins
// own vertical rhythm, so the grid gap must not add it again (even for inline gap).
const compare = [
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[row-gap:0]! @min-[34rem]/cards:not-has-[>[data-unstyled]]:-mt-(--cards-row-gap)",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:mt-(--cards-row-gap)",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:grid @min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:grid-cols-1",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:row-span-4 @min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:grid-rows-subgrid",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:[row-gap:0]!",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]]:row-[1/3]",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]]:grid",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]]:grid-rows-subgrid",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]]:[row-gap:0]!",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]]:row-start-2 @min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]]:self-start",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]:not(:first-child)]:mt-(--card-header-gap)",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-content]]:row-start-3",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-footer]]:row-start-4",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]:has(+[data-slot=card-content])]:mb-(--card-body-gap)",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-footer]]:self-end",
  "@min-[34rem]/cards:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-footer]:not(:first-child)]:mt-(--card-body-gap)",
];

// A shared track is meaningful only for ordered peers. Preserve natural flow
// for mixed media, wrappers, repeated regions and deliberately unstyled slots.
function comparable(node: React.ReactNode): boolean {
  if (!React.isValidElement<CardProps>(node) || node.type !== Card || node.props.unstyled) return false;
  const { className, classNames, children } = node.props;
  if (hasPairedGap(className) || hasPairedGap(classNames?.root) || hasPairedGap(classNames?.header)) return false;
  let previous = -1;
  return React.Children.toArray(children).every(slot => {
    if (!React.isValidElement<SlotProps<"div">>(slot) || slot.props.unstyled || hasPairedGap(slot.props.className)) return false;
    const index = slot.type === CardHeader ? 0 : slot.type === CardContent ? 1 : slot.type === CardFooter ? 2 : -1;
    if (index <= previous) return false;
    previous = index;
    return true;
  });
}

function useSingleColumn(custom: boolean, classes?: string) {
  const grid = React.useRef<HTMLDivElement>(null);
  const [single, setSingle] = React.useState<boolean>();
  React.useEffect(() => {
    const el = grid.current;
    if (!custom || !el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const tracks = getComputedStyle(el).gridTemplateColumns.match(/[\d.]+px/g);
      setSingle(!tracks || tracks.filter(track => parseFloat(track) > 0).length < 2);
    };
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    window.addEventListener("resize", measure);
    measure();
    return () => { resize.disconnect(); window.removeEventListener("resize", measure); };
  }, [custom, classes]);
  return { grid, single: custom && (single ?? classes?.split(/\s+/).includes("grid-cols-1")) };
}

export function CardGroup({ align = "independent", columns = 3, autoColumns = true, gridClassName, children, className, ...props }: CardGroupProps) {
  const automatic = autoColumns && !/(?:^|\s)grid-cols-/.test(gridClassName ?? "");
  const custom = !automatic || /:grid-cols-/.test(gridClassName ?? "");
  const { grid, single } = useSingleColumn(align === "compare" && custom, gridClassName);
  const shared = align === "compare" && (custom || columns !== 1) && !single &&
    !hasPairedGap(gridClassName) && React.Children.toArray(children).every(comparable);
  const mode = align === "compare" && !shared ? "independent" : align;
  return (
    <div data-slot="card-group" className={cn("@container/cards min-w-0 flow-root", className)} {...props}>
      <div ref={grid} data-card-align={mode} className={cn(
        "grid gap-md",
        automatic && "grid-cols-1",
        automatic && columns >= 2 && "@min-[34rem]/cards:grid-cols-2",
        automatic && columns >= 3 && "@min-[52rem]/cards:grid-cols-3",
        automatic && columns === 4 && "@min-[70rem]/cards:grid-cols-4",
        mode === "independent" && "items-start",
        align === "footer" && "[&>[data-slot=card]:not([data-unstyled])>[data-slot=card-footer]]:mt-auto",
        shared && compare,
        gridClassName,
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
  textAlign?: "start" | "center" | "end" | "justify";
  actions?: "start" | "center" | "end" | "between" | "around" | "evenly";
  heightMode?: "content" | "stretch";
}

// Keep the same subtree and keys as styling changes, even across custom wrappers.
const CardStyles = React.createContext<Pick<CardProps, "classNames" | "unstyled" | "actions">>({});

function useSlot(slot: keyof NonNullable<CardProps["classNames"]>, defaults: string, unstyled?: boolean, className?: string) {
  const parent = React.useContext(CardStyles);
  return cn(!(unstyled ?? parent.unstyled) && defaults, slot === "footer" && layoutClass("justify", parent.actions), parent.classNames?.[slot], className);
}

export function Card({ variant, heightMode, textAlign, actions, style, unstyled, classNames, className, children, ...props }: CardProps) {
  const surface = variant === undefined ? "rounded-lg border border-line bg-surface-raised [--surface-here:var(--color-surface-raised)] p-lg shadow-sm" : surfaces[variant];
  const root = cn(!unstyled && "flex min-w-0 flex-col gap-md text-fg", !unstyled && surface,
    heightMode === "content" && "self-start", heightMode === "stretch" && "self-stretch", layoutClass("text", textAlign), classNames?.root, className);
  const spacing = trackSpacing("--card-body-gap", style);
  return <CardStyles.Provider value={{ classNames, unstyled, actions }}>
    <div data-slot="card" data-variant={variant} data-unstyled={unstyled || undefined}
      style={unstyled ? style : { ...spacing, ...style } as React.CSSProperties} className={root} {...props}>{children}</div>
  </CardStyles.Provider>;
}

type SlotProps<T extends "div" | "p"> = React.ComponentProps<T> & { unstyled?: boolean };

export function CardHeader({ unstyled, className, style, ...props }: SlotProps<"div">) {
  const classes = useSlot("header", "flex flex-col gap-2xs", unstyled, className);
  const spacing = trackSpacing("--card-header-gap", style);
  return <div data-slot="card-header" className={classes}
    style={{ ...spacing, ...style } as React.CSSProperties} {...props} />;
}

export interface CardTitleProps extends React.ComponentProps<"h3"> {
  /** Level of the title heading: pick the one that fits the page outline. */
  unstyled?: boolean;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

export function CardTitle({ headingLevel = 3, unstyled, className, ...props }: CardTitleProps) {
  const Heading = `h${headingLevel}` as const;
  return <Heading data-slot="card-title" className={useSlot("title", "text-section-title font-semibold break-keep wrap-anywhere", unstyled, className)} {...props} />;
}

export function CardDescription({ unstyled, className, ...props }: SlotProps<"p">) {
  return <p data-slot="card-description" className={useSlot("description", "text-body-sm wrap-anywhere text-fg-subtle", unstyled, className)} {...props} />;
}

export function CardContent({ unstyled, className, ...props }: SlotProps<"div">) {
  return <div data-slot="card-content" className={useSlot("content", "min-w-0 text-body-sm wrap-anywhere", unstyled, className)} {...props} />;
}

export function CardFooter({ unstyled, className, ...props }: SlotProps<"div">) {
  return <div data-slot="card-footer" className={useSlot("footer", "flex flex-wrap items-center justify-end gap-sm", unstyled, className)} {...props} />;
}
