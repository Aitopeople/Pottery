import * as React from "react";
import { cn } from "@/lib/utils";

/** The caption's id, so a scrolling table's region can be named by it. */
const CaptionId = React.createContext<string | undefined>(undefined);
type OverflowMode = "wrap" | "nowrap" | "truncate" | "fade";
const Overflow = React.createContext<OverflowMode>("wrap");

/** Whether the container's content is wider than it, and the table caption's id if it has one; kept up to date on resize. */
function useScrollState(ref: React.RefObject<HTMLElement | null>, reserveRows?: number) {
  const [state, setState] = React.useState<{ scrolls: boolean; reservedHeight?: number; caption?: string; fitsHeader: boolean }>({ scrolls: false, fitsHeader: true });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const table = el.querySelector<HTMLTableElement>(":scope > table");
    const measure = () => {
      const fitsHeader = !table?.tHead || el.scrollHeight <= el.clientHeight + 1 || table.tHead.offsetHeight + 44 <= el.clientHeight;
      // A button can raise every row above its density floor. On a short page
      // reserve the missing tracks at the smallest actual row height.
      const body = table?.tBodies[0];
      let reservedHeight: number | undefined;
      if (reserveRows && table && body?.rows.length && body.rows.length < reserveRows) {
        const heights = Array.from(body.rows, row => row.getBoundingClientRect().height).filter(h => h > 0);
        if (heights.length) {
          // Do not multiply the height of an empty state or a long expanded row.
          const base = parseFloat(getComputedStyle(el.ownerDocument.documentElement).fontSize);
          const track = Math.min(Math.round(Math.min(...heights)), base * 4);
          reservedHeight = table.getBoundingClientRect().height + (reserveRows - heights.length) * track;
        }
      }
      const next = { reservedHeight, fitsHeader, scrolls: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1, caption: el.querySelector(":scope > table > caption")?.id || undefined };
      setState((prev) => (prev.reservedHeight === next.reservedHeight && prev.scrolls === next.scrolls && prev.caption === next.caption && prev.fitsHeader === next.fitsHeader ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (table) observer.observe(table);
    if (table?.tHead) observer.observe(table.tHead);
    return () => observer.disconnect();
  }, [ref, reserveRows]);
  return state;
}

// Native focus scroll can stop behind a pinned column or a sticky header.
// Measure the actual scrollport after focus moves, including its scrollbar.
function revealTableFocus({ target, currentTarget: view }: React.FocusEvent<HTMLDivElement>) {
  if (view.scrollHeight <= view.clientHeight && view.scrollWidth <= view.clientWidth) return;
  requestAnimationFrame(() => {
    if (!target.isConnected || !target.matches(":focus-visible") || target.closest('[data-slot="table-container"]') !== view) return;
    const table = target.closest("table");
    const head = table?.tHead;
    if (!head || table.parentElement !== view) return;
    const frame = view.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const rtl = getComputedStyle(table).direction === "rtl";
    let left = frame.left + view.clientLeft;
    let top = frame.top + view.clientTop;
    let right = left + view.clientWidth;
    const bottom = top + view.clientHeight;
    if (!head.contains(target) && getComputedStyle(head).position === "sticky") top = Math.max(top, head.getBoundingClientRect().bottom);
    const cell = target.closest<HTMLTableCellElement>("th,td");
    if (cell && cell.style.position !== "sticky" && cell.colSpan === 1) {
      for (const peer of Array.from(head.rows[0]?.cells ?? [])) {
        if (peer.style.position !== "sticky") continue;
        const start = peer.style.insetInlineStart !== "" && peer.cellIndex < cell.cellIndex;
        const end = peer.style.insetInlineEnd !== "" && peer.cellIndex > cell.cellIndex;
        if (!start && !end) continue;
        const pin = peer.getBoundingClientRect();
        if (start !== rtl) left = Math.max(left, pin.right);
        else right = Math.min(right, pin.left);
      }
    }
    const shift = (min: number, max: number, a: number, b: number) => {
      if (max <= min || (a <= min && b >= max)) return 0;
      return a < min ? a - min : b > max ? b - max : 0;
    };
    const dx = shift(left, right, box.left, box.right);
    const dy = shift(top, bottom, box.top, box.bottom);
    if (Math.abs(dx) > 0.5) view.scrollLeft += dx;
    if (Math.abs(dy) > 0.5) view.scrollTop += dy;
  });
}

/**
 * A table in a container that scrolls sideways when the table is wider. Only then does the container
 * take focus, so keyboard users can scroll it with the arrow keys (WCAG 2.1.1); it is a region named by
 * the table's aria-label, aria-labelledby or caption. A table that fits adds no stop to the Tab order.
 */
export interface TableMarkupProps extends React.ComponentProps<"table"> {
  /** Use inset when the parent owns the outline and corners. */
  surface?: "plain" | "quiet" | "inset" | "outlined";
  density?: "compact" | "regular" | "spacious";
  overflowMode?: OverflowMode;
  layout?: "auto" | "fixed";
  stickyHeader?: boolean;
  maxHeight?: React.CSSProperties["maxHeight"];
  /** Keep space for missing rows on short pages without adding placeholder records. */
  reserveRows?: number;
}

const rowRem = { compact: 2.25, regular: 2.75, spacious: 3.25 };

export function TableRoot({ className, surface = "plain", density = "regular", overflowMode = "wrap", layout = "auto", stickyHeader, maxHeight, reserveRows, ...props }: TableMarkupProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const captionId = React.useId();
  const reserve = layout === "fixed" && reserveRows && reserveRows > 0 && maxHeight == null ? reserveRows : undefined;
  const { scrolls, caption, fitsHeader, reservedHeight } = useScrollState(ref, reserve);
  const minHeight = reserve
    ? reservedHeight ?? "calc(var(--spacing-control-lg, 2.5rem) + " + reserve * rowRem[density] + "rem)"
    : undefined;
  const name = props["aria-label"];
  const labelledBy = props["aria-labelledby"] ?? caption;
  const region = scrolls ? { tabIndex: 0, ...(name || labelledBy ? { role: "region", "aria-label": name, "aria-labelledby": name ? undefined : labelledBy } : {}) } : {};
  return (
    <CaptionId.Provider value={captionId}>
      <div ref={ref} data-slot="table-container" data-surface={surface} onFocusCapture={revealTableFocus}
        style={{ maxHeight, minHeight, scrollbarGutter: maxHeight != null && maxHeight !== "none" ? "stable" : undefined }} data-scrollable={scrolls ? "" : undefined} className="cn-container" {...region}>
        <Overflow.Provider value={overflowMode}>
          <table data-slot="table" data-surface={surface} data-density={density} data-layout={layout} data-sticky-header={stickyHeader && fitsHeader || undefined} className={cn("cn-table", layout === "fixed" && "cn-fixed", className)} {...props} />
        </Overflow.Provider>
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
  /** Visual tracking only. Does not make a row clickable. */
  highlightOnHover?: boolean;
}

export function TableRow({ selected, highlightOnHover, className, ...props }: TableRowProps) {
  return <tr data-slot="table-row" data-highlight={highlightOnHover || undefined} data-selected={selected ? "" : undefined} className={cn("cn-row", className)} {...props} />;
}

const aligns = { start: "text-start", end: "text-end tabular-nums", left: "cn-align-left", center: "cn-align-center", right: "cn-align-right" } as const;

type CellPlacement = {
  align?: keyof typeof aligns;
  sticky?: "start" | "end";
  /** Combined width of the tracks pinned closer to the same edge. */
  stickyOffset?: React.CSSProperties["insetInlineStart"];
};

function cellStyle(edge: CellPlacement["sticky"], offset: CellPlacement["stickyOffset"] = 0, style?: React.CSSProperties): React.CSSProperties | undefined {
  if (!edge) return style;
  return { position: "sticky", [edge === "start" ? "insetInlineStart" : "insetInlineEnd"]: offset, ...style };
}

/** `align` sets the text alignment; right-align amounts and counts. Headers follow the writing direction by default. */
export function TableHead({ className, align = "start", sticky, stickyOffset, style, ...props }: Omit<React.ComponentProps<"th">, "align"> & CellPlacement) {
  const placement = cellStyle(sticky, stickyOffset, style);
  return <th data-slot="table-head" style={placement} className={cn("cn-head", props.scope === "row" ? "cn-row-head" : "cn-col-head", placement?.position === "sticky" && (sticky && props.scope === "row" ? "cn-pin" : "cn-head-pin"), aligns[align], className)} {...props} />;
}

// One observer per document. Each cell still receives its own width changes.
// Loading a web font can change text width without resizing the cell.
type TextMeasurements = {
  observer: ResizeObserver;
  callbacks: Map<Element, () => void>;
  onFontsReady: () => void;
};
const measurements = new WeakMap<Document, TextMeasurements>();

function observeText(el: HTMLSpanElement, measure: () => void) {
  const doc = el.ownerDocument;
  let group = measurements.get(doc);
  if (!group) {
    const callbacks = new Map<Element, () => void>();
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) callbacks.get(entry.target)?.();
    });
    const onFontsReady = () => { for (const callback of callbacks.values()) callback(); };
    group = { observer, callbacks, onFontsReady };
    doc.fonts?.addEventListener("loadingdone", onFontsReady);
    measurements.set(doc, group);
  }
  const { observer, callbacks, onFontsReady } = group;
  callbacks.set(el, measure);
  observer.observe(el);
  measure();
  return () => {
    callbacks.delete(el);
    observer.unobserve(el);
    if (callbacks.size) return;
    doc.fonts?.removeEventListener("loadingdone", onFontsReady);
    observer.disconnect();
    measurements.delete(doc);
  };
}

/** Only plain text can be collapsed. Never hide a link, button or other custom cell. */
function CellText({ text, fade }: { text: string; fade: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [clipped, setClipped] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    return observeText(el, () => {
      const next = el.scrollWidth > el.clientWidth + 1;
      if (next === clipped) return;
      // Don't discard keyboard focus if the window grows while the disclosure is focused.
      if (!next && el.parentElement === el.ownerDocument.activeElement) return;
      setClipped(next);
    });
  }, [text, clipped, expanded]);
  const label = <span ref={ref} className={expanded ? "cn-expanded" : fade && clipped ? "cn-fade" : "cn-truncated"}>{text}</span>;
  return clipped ? (
    <button type="button" data-slot="table-disclosure" className="cn-disclosure" aria-expanded={expanded}
      onBlur={() => {
        const el = ref.current;
        if (!expanded && el && el.scrollWidth <= el.clientWidth + 1) setClipped(false);
      }}
      onClick={event => {
        event.stopPropagation();
        setExpanded(!expanded);
      }}>{label}</button>
  ) : label;
}

export function TableCell({ className, align, children, overflowMode, sticky, stickyOffset, style, ...props }: Omit<React.ComponentProps<"td">, "align"> & CellPlacement & { overflowMode?: OverflowMode }) {
  const inherited = React.useContext(Overflow);
  const mode = overflowMode ?? inherited;
  const placement = cellStyle(sticky, stickyOffset, style);
  const plain = typeof children === "string" || typeof children === "number";
  return (
    <td data-slot="table-cell" style={placement} className={cn("cn-cell", placement?.position === "sticky" && "cn-pin", plain && mode === "nowrap" && "cn-nowrap", align && aligns[align], className)} {...props}>
      {(mode === "truncate" || mode === "fade") && typeof children === "string" ? <CellText key={children} text={children} fade={mode === "fade"} /> : children}
    </td>
  );
}

export function TableCaption({ className, id, ...props }: React.ComponentProps<"caption">) {
  const captionId = React.useContext(CaptionId);
  return <caption id={id ?? captionId} data-slot="table-caption" className={cn("cn-caption", className)} {...props} />;
}

// Native-only entry for screens that never need the record engine.
export { TableRoot as Table };
