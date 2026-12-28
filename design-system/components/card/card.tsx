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
  "ptry-peer:not-has-[>[data-unstyled]]:[row-gap:0]! ptry-peer:not-has-[>[data-unstyled]]:-mt-(--cards-row-gap)",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:mt-(--cards-row-gap)",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:grid ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:grid-cols-1",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:row-span-4 ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:grid-rows-subgrid",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]]:[row-gap:0]!",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]]:row-[1/3]",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]]:grid",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]]:grid-rows-subgrid",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]]:[row-gap:0]!",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]]:row-start-2 ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]]:self-start",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]>[data-slot=card-description]:not(:first-child)]:mt-(--card-header-gap)",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-content]]:row-start-3",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-footer]]:row-start-4",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-header]:has(+[data-slot=card-content])]:mb-(--card-body-gap)",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-footer]]:self-end",
  "ptry-peer:not-has-[>[data-unstyled]]:[&>[data-slot=card]>[data-slot=card-footer]:not(:first-child)]:mt-(--card-body-gap)",
];

// The same slot contract applies to a Card returned from a project component.
// Unknown React wrappers are checked against their rendered roots, never invoked.
function ordered({ className, classNames, children, unstyled, layout }: CardProps): boolean {
  if (layout === "flow" || unstyled || hasPairedGap(className) || hasPairedGap(classNames?.root) || hasPairedGap(classNames?.header)) return false;
  let previous = -1;
  return React.Children.toArray(children).every(slot => {
    if (!React.isValidElement<SlotProps<"div">>(slot) || slot.props.unstyled || hasPairedGap(slot.props.className)) return false;
    const index = slot.type === CardHeader ? 0 : slot.type === CardContent ? 1 : slot.type === CardFooter ? 2 : -1;
    if (index <= previous) return false;
    previous = index;
    return true;
  });
}

function useRenderedPeers(grid: React.RefObject<HTMLDivElement | null>, inspect: boolean) {
  const [compatible, setCompatible] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = grid.current;
    if (!inspect || !el) return;
    const read = () => setCompatible(el.childElementCount > 0 && Array.from(el.childNodes).every(child =>
      child.nodeType === 8 || (child instanceof Element && child.matches('[data-slot="card"][data-card-peer]'))));
    const observer = new MutationObserver(read);
    observer.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-card-peer", "data-slot"] });
    read();
    return () => observer.disconnect();
  }, [grid, inspect]);
  return compatible;
}

function useSingleColumn(inspect: boolean, classes?: string) {
  const grid = React.useRef<HTMLDivElement>(null);
  const [single, setSingle] = React.useState<boolean>();
  React.useEffect(() => {
    const el = grid.current;
    if (!inspect || !el) return;
    const measure = () => {
      const tracks = getComputedStyle(el).gridTemplateColumns.match(/[\d.]+px/g);
      if (tracks) setSingle(tracks.filter(track => parseFloat(track) > 0).length < 2);
    };
    const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    resize?.observe(el);
    // Theme or class changes can alter tracks without changing the grid box.
    const observer = typeof MutationObserver === "undefined" ? undefined : new MutationObserver(measure);
    for (let node: HTMLElement | null = el; node; node = node.parentElement)
      observer?.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    window.addEventListener("resize", measure);
    measure();
    return () => { observer?.disconnect(); resize?.disconnect(); window.removeEventListener("resize", measure); };
  }, [inspect, classes]);
  return { grid, multiple: inspect && single === false, single: inspect && (single ?? classes?.split(/\s+/).includes("grid-cols-1")) };
}

export function CardGroup({ align = "independent", columns = 3, autoColumns = true, gridClassName, children, className, ...props }: CardGroupProps) {
  const automatic = autoColumns && !/(?:^|\s)!?(?:grid-cols-|\[grid(?:-template(?:-columns)?)?:)/.test(gridClassName ?? "");
  // A project stylesheet may provide multiple columns below our first breakpoint.
  const { grid, single, multiple } = useSingleColumn(align === "compare", gridClassName);
  const custom = multiple || !automatic || /:!?(?:grid-cols-|\[grid(?:-template(?:-columns)?)?:)/.test(gridClassName ?? "");
  const nodes = React.Children.toArray(children);
  const wrapped = align === "compare" && nodes.some(node => !React.isValidElement(node) || node.type !== Card);
  const peers = useRenderedPeers(grid, wrapped);
  const shared = align === "compare" && (custom || columns !== 1) && !single &&
    !hasPairedGap(gridClassName) && (wrapped ? peers : nodes.every(node => React.isValidElement<CardProps>(node) && ordered(node.props)));
  const mode = align === "compare" && !shared ? "independent" : align;
  return (
    <div data-slot="card-group" className={cn("@container/cards min-w-0 flow-root", className)} {...props}>
      <div ref={grid} data-card-align={mode} data-card-custom={custom || undefined} className={cn(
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
  layout?: "stack" | "flow";
  unstyled?: boolean;
  /** Styles for the root and slots including titles and descriptions within the header. Individual slot props take precedence. */
  classNames?: Partial<Record<"root" | "header" | "content" | "footer" | "title" | "description", string>>;
  textAlign?: "start" | "center" | "end" | "justify";
  actions?: "start" | "center" | "end" | "between" | "around" | "evenly";
  heightMode?: "content" | "stretch";
}

// Keep the same subtree and keys as styling changes, even across custom wrappers.
const CardStyles = React.createContext<Pick<CardProps, "classNames" | "unstyled" | "actions" | "layout">>({});

function useSlot(slot: keyof NonNullable<CardProps["classNames"]>, defaults: string, unstyled?: boolean, className?: string) {
  const parent = React.useContext(CardStyles);
  const flow = parent.layout === "flow" && unstyled === undefined;
  const slotDefaults = flow && slot === "header" ? "" : flow && slot === "footer" ? (parent.actions ? "flex flex-wrap" : "") : defaults;
  return cn(!(unstyled ?? parent.unstyled) && slotDefaults, slot === "footer" && layoutClass("justify", parent.actions), parent.classNames?.[slot], className);
}

export function Card({ variant, layout, heightMode, textAlign, actions, style, unstyled, classNames, className, children, ...props }: CardProps) {
  const surface = variant === undefined ? "rounded-lg border border-line bg-surface-raised [--surface-here:var(--color-surface-raised)] p-lg shadow-sm" : surfaces[variant];
  const root = cn(!unstyled && (layout === "flow" ? "min-w-0 text-fg" : "flex min-w-0 flex-col gap-md text-fg"), !unstyled && surface,
    heightMode === "content" && "self-start", heightMode === "stretch" && "self-stretch", layoutClass("text", textAlign), classNames?.root, className);
  const spacing = trackSpacing("--card-body-gap", style);
  return <CardStyles.Provider value={{ classNames, unstyled, layout, actions }}>
    <div data-slot="card" data-card-peer={ordered({ className, classNames, unstyled, layout, children }) || undefined} data-variant={variant} data-unstyled={unstyled || undefined}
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
