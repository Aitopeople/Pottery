import * as React from "react";
import { cn } from "@/lib/utils";

/** The caption's id, so a scrolling table's region can be named by it. */
const CaptionId = React.createContext<string | undefined>(undefined);

/** Whether the container's content is wider than it, and the table caption's id if it has one; kept up to date on resize. */
function useScrollState(ref: React.RefObject<HTMLElement | null>) {
  const [state, setState] = React.useState<{ scrolls: boolean; caption?: string }>({ scrolls: false });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const next = { scrolls: el.scrollWidth > el.clientWidth + 1, caption: el.querySelector(":scope > table > caption")?.id || undefined };
      setState((prev) => (prev.scrolls === next.scrolls && prev.caption === next.caption ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [ref]);
  return state;
}

/**
 * A table in a container that scrolls sideways when the table is wider. Only then does the container
 * take focus, so keyboard users can scroll it with the arrow keys (WCAG 2.1.1); it is a region named by
 * the table's aria-label, aria-labelledby or caption. A table that fits adds no stop to the Tab order.
 */
export function Table({ className, ...props }: React.ComponentProps<"table">) {
  const ref = React.useRef<HTMLDivElement>(null);
  const captionId = React.useId();
  const { scrolls, caption } = useScrollState(ref);
  const name = props["aria-label"];
  const labelledBy = props["aria-labelledby"] ?? caption;
  const region = scrolls ? { tabIndex: 0, ...(name || labelledBy ? { role: "region", "aria-label": name, "aria-labelledby": name ? undefined : labelledBy } : {}) } : {};
  return (
    <CaptionId.Provider value={captionId}>
      <div ref={ref} data-slot="table-container" data-scrollable={scrolls ? "" : undefined} className="relative w-full overflow-x-auto rounded-sm outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" {...region}>
        <table data-slot="table" className={cn("w-full caption-bottom border-collapse text-body-sm text-fg", className)} {...props} />
      </div>
    </CaptionId.Provider>
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={cn("border-b border-line", className)} {...props} />;
}

export function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("[&_tr:last-child]:border-b-0", className)} {...props} />;
}

export interface TableRowProps extends React.ComponentProps<"tr"> {
  selected?: boolean;
}

export function TableRow({ selected, className, ...props }: TableRowProps) {
  return <tr data-slot="table-row" data-selected={selected ? "" : undefined} className={cn("border-b border-line transition-colors hover:bg-surface-subtle data-selected:bg-primary-subtle", className)} {...props} />;
}

const aligns = { left: "text-left", center: "text-center", right: "text-right" } as const;

/** `align` sets the text alignment; right-align amounts and counts. Headers are left-aligned by default. */
export function TableHead({ className, align = "left", ...props }: React.ComponentProps<"th"> & { align?: keyof typeof aligns }) {
  return <th data-slot="table-head" className={cn("h-control-md px-(--table-head-padding-x) align-middle font-medium whitespace-nowrap text-fg-subtle has-[[role=checkbox]]:pr-0", aligns[align], className)} {...props} />;
}

export function TableCell({ className, align, ...props }: React.ComponentProps<"td"> & { align?: keyof typeof aligns }) {
  return <td data-slot="table-cell" className={cn("p-(--table-cell-padding) align-middle has-[[role=checkbox]]:pr-0", align && aligns[align], className)} {...props} />;
}

export function TableCaption({ className, id, ...props }: React.ComponentProps<"caption">) {
  const captionId = React.useContext(CaptionId);
  return <caption id={id ?? captionId} data-slot="table-caption" className={cn("mt-sm text-body-sm text-fg-subtle", className)} {...props} />;
}
