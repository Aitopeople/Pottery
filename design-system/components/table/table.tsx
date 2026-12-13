import * as React from "react";
import { cn } from "@/lib/utils";

/** The caption's id, so a scrolling table's region can be named by it. */
const CaptionId = React.createContext<string | undefined>(undefined);
const Truncate = React.createContext(false);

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
export interface TableProps extends React.ComponentProps<"table"> {
  density?: "compact" | "regular" | "spacious";
  overflowMode?: "wrap" | "truncate";
}

export function Table({ className, density = "regular", overflowMode = "wrap", ...props }: TableProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const captionId = React.useId();
  const { scrolls, caption } = useScrollState(ref);
  const name = props["aria-label"];
  const labelledBy = props["aria-labelledby"] ?? caption;
  const region = scrolls ? { tabIndex: 0, ...(name || labelledBy ? { role: "region", "aria-label": name, "aria-labelledby": name ? undefined : labelledBy } : {}) } : {};
  return (
    <CaptionId.Provider value={captionId}>
      <div ref={ref} data-slot="table-container" data-scrollable={scrolls ? "" : undefined} className="cn-container" {...region}>
        <Truncate.Provider value={overflowMode === "truncate"}>
          <table data-slot="table" data-density={density} className={cn("cn-table", className)} {...props} />
        </Truncate.Provider>
      </div>
    </CaptionId.Provider>
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={cn("cn-header", className)} {...props} />;
}

export function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn("cn-body", className)} {...props} />;
}

export interface TableRowProps extends React.ComponentProps<"tr"> {
  selected?: boolean;
}

export function TableRow({ selected, className, ...props }: TableRowProps) {
  return <tr data-slot="table-row" data-selected={selected ? "" : undefined} className={cn("cn-row", className)} {...props} />;
}

const aligns = { left: "cn-align-left", center: "cn-align-center", right: "cn-align-right" } as const;

/** `align` sets the text alignment; right-align amounts and counts. Headers are left-aligned by default. */
export function TableHead({ className, align = "left", ...props }: React.ComponentProps<"th"> & { align?: keyof typeof aligns }) {
  return <th data-slot="table-head" className={cn("cn-head", aligns[align], className)} {...props} />;
}

/** Only plain text can be collapsed. Never hide a link, button or other custom cell. */
function CellText({ text }: { text: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [clipped, setClipped] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    const measure = () => setClipped(el.scrollWidth > el.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [text, clipped, expanded]);
  const label = <span ref={ref} className={expanded ? "cn-expanded" : "cn-truncated"}>{text}</span>;
  return clipped ? (
    <button type="button" className="cn-disclosure" aria-expanded={expanded} onClick={event => {
      event.stopPropagation();
      setExpanded(!expanded);
    }}>{label}</button>
  ) : label;
}

export function TableCell({ className, align, children, ...props }: React.ComponentProps<"td"> & { align?: keyof typeof aligns }) {
  const truncate = React.useContext(Truncate);
  return (
    <td data-slot="table-cell" className={cn("cn-cell", align && aligns[align], className)} {...props}>
      {truncate && typeof children === "string" ? <CellText text={children} /> : children}
    </td>
  );
}

export function TableCaption({ className, id, ...props }: React.ComponentProps<"caption">) {
  const captionId = React.useContext(CaptionId);
  return <caption id={id ?? captionId} data-slot="table-caption" className={cn("cn-caption", className)} {...props} />;
}
