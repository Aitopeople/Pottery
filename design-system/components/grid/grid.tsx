import * as React from "react";
import { cn } from "@/lib/utils";
import { layoutClass, gapProps, type Responsive, type Space, type Align } from "@/lib/layout";
export type { Space } from "@/lib/layout";

type Twelfths = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
type Columns = Twelfths | 13 | 14 | 15 | 16;

// Literal candidates keep installed Tailwind builds self-contained. The last
// two rows query this grid's boundary, independent of intermediate containers.
const columnsByScope = [
  "grid-cols-1 grid-cols-2 grid-cols-3 grid-cols-4 grid-cols-5 grid-cols-6 grid-cols-7 grid-cols-8 grid-cols-9 grid-cols-10 grid-cols-11 grid-cols-12 grid-cols-13 grid-cols-14 grid-cols-15 grid-cols-16",
  "md:grid-cols-1 md:grid-cols-2 md:grid-cols-3 md:grid-cols-4 md:grid-cols-5 md:grid-cols-6 md:grid-cols-7 md:grid-cols-8 md:grid-cols-9 md:grid-cols-10 md:grid-cols-11 md:grid-cols-12 md:grid-cols-13 md:grid-cols-14 md:grid-cols-15 md:grid-cols-16",
  "lg:grid-cols-1 lg:grid-cols-2 lg:grid-cols-3 lg:grid-cols-4 lg:grid-cols-5 lg:grid-cols-6 lg:grid-cols-7 lg:grid-cols-8 lg:grid-cols-9 lg:grid-cols-10 lg:grid-cols-11 lg:grid-cols-12 lg:grid-cols-13 lg:grid-cols-14 lg:grid-cols-15 lg:grid-cols-16",
  "@min-[42rem]/ptry-grid:grid-cols-1 @min-[42rem]/ptry-grid:grid-cols-2 @min-[42rem]/ptry-grid:grid-cols-3 @min-[42rem]/ptry-grid:grid-cols-4 @min-[42rem]/ptry-grid:grid-cols-5 @min-[42rem]/ptry-grid:grid-cols-6 @min-[42rem]/ptry-grid:grid-cols-7 @min-[42rem]/ptry-grid:grid-cols-8 @min-[42rem]/ptry-grid:grid-cols-9 @min-[42rem]/ptry-grid:grid-cols-10 @min-[42rem]/ptry-grid:grid-cols-11 @min-[42rem]/ptry-grid:grid-cols-12 @min-[42rem]/ptry-grid:grid-cols-13 @min-[42rem]/ptry-grid:grid-cols-14 @min-[42rem]/ptry-grid:grid-cols-15 @min-[42rem]/ptry-grid:grid-cols-16",
  "@min-[56rem]/ptry-grid:grid-cols-1 @min-[56rem]/ptry-grid:grid-cols-2 @min-[56rem]/ptry-grid:grid-cols-3 @min-[56rem]/ptry-grid:grid-cols-4 @min-[56rem]/ptry-grid:grid-cols-5 @min-[56rem]/ptry-grid:grid-cols-6 @min-[56rem]/ptry-grid:grid-cols-7 @min-[56rem]/ptry-grid:grid-cols-8 @min-[56rem]/ptry-grid:grid-cols-9 @min-[56rem]/ptry-grid:grid-cols-10 @min-[56rem]/ptry-grid:grid-cols-11 @min-[56rem]/ptry-grid:grid-cols-12 @min-[56rem]/ptry-grid:grid-cols-13 @min-[56rem]/ptry-grid:grid-cols-14 @min-[56rem]/ptry-grid:grid-cols-15 @min-[56rem]/ptry-grid:grid-cols-16",
].map(row => row.split(" "));
const spansByScope = [
  "col-span-1 col-span-2 col-span-3 col-span-4 col-span-5 col-span-6 col-span-7 col-span-8 col-span-9 col-span-10 col-span-11 col-span-12 col-span-13 col-span-14 col-span-15 col-span-16",
  "md:col-span-1 md:col-span-2 md:col-span-3 md:col-span-4 md:col-span-5 md:col-span-6 md:col-span-7 md:col-span-8 md:col-span-9 md:col-span-10 md:col-span-11 md:col-span-12 md:col-span-13 md:col-span-14 md:col-span-15 md:col-span-16",
  "lg:col-span-1 lg:col-span-2 lg:col-span-3 lg:col-span-4 lg:col-span-5 lg:col-span-6 lg:col-span-7 lg:col-span-8 lg:col-span-9 lg:col-span-10 lg:col-span-11 lg:col-span-12 lg:col-span-13 lg:col-span-14 lg:col-span-15 lg:col-span-16",
  "@min-[42rem]/ptry-grid:col-span-1 @min-[42rem]/ptry-grid:col-span-2 @min-[42rem]/ptry-grid:col-span-3 @min-[42rem]/ptry-grid:col-span-4 @min-[42rem]/ptry-grid:col-span-5 @min-[42rem]/ptry-grid:col-span-6 @min-[42rem]/ptry-grid:col-span-7 @min-[42rem]/ptry-grid:col-span-8 @min-[42rem]/ptry-grid:col-span-9 @min-[42rem]/ptry-grid:col-span-10 @min-[42rem]/ptry-grid:col-span-11 @min-[42rem]/ptry-grid:col-span-12 @min-[42rem]/ptry-grid:col-span-13 @min-[42rem]/ptry-grid:col-span-14 @min-[42rem]/ptry-grid:col-span-15 @min-[42rem]/ptry-grid:col-span-16",
  "@min-[56rem]/ptry-grid:col-span-1 @min-[56rem]/ptry-grid:col-span-2 @min-[56rem]/ptry-grid:col-span-3 @min-[56rem]/ptry-grid:col-span-4 @min-[56rem]/ptry-grid:col-span-5 @min-[56rem]/ptry-grid:col-span-6 @min-[56rem]/ptry-grid:col-span-7 @min-[56rem]/ptry-grid:col-span-8 @min-[56rem]/ptry-grid:col-span-9 @min-[56rem]/ptry-grid:col-span-10 @min-[56rem]/ptry-grid:col-span-11 @min-[56rem]/ptry-grid:col-span-12 @min-[56rem]/ptry-grid:col-span-13 @min-[56rem]/ptry-grid:col-span-14 @min-[56rem]/ptry-grid:col-span-15 @min-[56rem]/ptry-grid:col-span-16",
].map(row => row.split(" "));
const placement = [
  "col-(--ptry-placement)",
  "md:col-(--ptry-placement-md)",
  "lg:col-(--ptry-placement-lg)",
  "@min-[42rem]/ptry-grid:col-(--ptry-placement-md)",
  "@min-[56rem]/ptry-grid:col-(--ptry-placement-lg)",
];
const rows = [
  "row-span-(--ptry-rows)",
  "md:row-span-(--ptry-rows-md)",
  "lg:row-span-(--ptry-rows-lg)",
  "@min-[42rem]/ptry-grid:row-span-(--ptry-rows-md)",
  "@min-[56rem]/ptry-grid:row-span-(--ptry-rows-lg)",
];
const points = ["base", "md", "lg"] as const;
const scope = (index: number, local: boolean) => local && index ? index + 2 : index;

// A numeric containerSpan is a fraction of twelve. Resolve each breakpoint
// against the nearest Grid, including custom column counts and nested grids.
type Counts = readonly [Columns, Columns, Columns];
type TrackInfo = { local: boolean; counts: Counts | "custom" | "cascade" };
const LocalTracks = React.createContext<TrackInfo | null>(null);
const defaultTracks: Counts = [1, 2, 12];

function fraction(span: Twelfths, counts: Counts) {
  const at = (columns: Columns) => Math.ceil(columns * span / 12) as Columns;
  return { base: at(counts[0]), md: at(counts[1]), lg: at(counts[2]) };
}

export interface GridProps extends React.ComponentProps<"div"> {
  container?: boolean;
  /** Extra layout on the query boundary, e.g. placement inside a parent grid. */
  containerClassName?: string;
  containerStyle?: React.CSSProperties;
  gap?: Responsive<Space | (string & {})>;
  rowGap?: Responsive<Space | (string & {})>;
  columnGap?: Responsive<Space | (string & {})>;
  align?: Responsive<Align>;
  justifyItems?: Responsive<"start" | "center" | "end" | "stretch">;
  columns?: Responsive<Columns | (string & {})>;
}

// Width and flex sizing must affect the query owner. Keep decoration, padding,
// arbitrary selectors and the actual grid declarations on the inner element.
function frameProps(className: string | undefined, style: React.CSSProperties | undefined) {
  const outer: string[] = [], inner: string[] = [];
  // Keep the literal utilities discoverable by Tailwind. If hidden can
  // collapse the frame, also mirror the caller's display reset at each scope.
  const tokens = (className?.split(/\s+/) ?? []).map(token => {
    // Query variants may contain arbitrary breakpoints. Never move child selectors.
    const utility = /^(?:(?:[\w@./-]|\[[\d.]+(?:px|rem|em)\])+:)*!?([^:]+)$/.exec(token)?.[1]?.replace(/!$/, "") ?? "";
    return { token, utility };
  });
  const square = tokens.some(({ utility }) => utility.startsWith("size-"));
  if (square) inner.push("h-full");
  const collapses = tokens.some(({ utility }) => utility === "hidden");
  for (const { token, utility } of tokens) {
    const placement = /^-?(?:(?:size|w|min-w|max-w|basis|self|justify-self|place-self|order|m[xysetblr]?|col-(?:span|start|end)|row-(?:span|start|end))-|(?:grow|shrink)(?:-|$)|flex-(?:auto|initial|none|\d+|\[))/.test(utility);
    if (collapses && /^(?:grid|flex|block|inline-grid|inline-flex|inline-block)$/.test(utility)) outer.push(token);
    (placement || (square && utility.startsWith("h-")) || utility === "hidden" ? outer : inner).push(token);
  }
  const gridStyle = { ...style }, frame: React.CSSProperties = {};
  for (const key of ["width", "maxWidth", "minWidth", "inlineSize", "maxInlineSize", "minInlineSize",
    "flex", "flexGrow", "flexShrink", "flexBasis", "alignSelf", "justifySelf", "placeSelf", "gridArea", "gridColumn",
    "gridColumnStart", "gridColumnEnd", "gridRow", "gridRowStart", "gridRowEnd", "order", "margin",
    "marginInline", "marginInlineStart", "marginInlineEnd", "marginBlock", "marginBlockStart", "marginBlockEnd", "marginLeft", "marginRight", "marginTop", "marginBottom"] as const) {
    if (style?.[key] === undefined) continue;
    Object.assign(frame, { [key]: style[key] });
    delete gridStyle[key];
  }
  if (style?.display === "none") frame.display = "none";
  return { outer, inner, frame, gridStyle };
}

export function Grid({
  container, gap = "md", rowGap, columnGap, align, justifyItems, columns = container ? { base: 1, md: 2, lg: 12 } : { base: 4, md: 8, lg: 12 },
  className, containerClassName, containerStyle, ...props
}: GridProps) {
  const boundary = container ? frameProps(className, props.style) : undefined;
  const values = typeof columns === "object" ? columns : { base: columns };
  const custom = Object.values(values).some(value => typeof value === "string");
  const unknown = custom || !!(props.style?.gridTemplateColumns || props.style?.gridTemplate || props.style?.grid ||
    /(?:^|\s|:)!?\[grid(?:-template(?:-columns)?)?:/.test(className ?? ""));
  // For mixed queries the stylesheet knows the winning grid-cols utility.
  const cascade = !unknown && /(?:^|\s|:)!?grid-cols-/.test(className ?? "");
  // A base override owns the whole range. Do not restore implicit md/lg columns over it.
  const ownsBase = /(?:^|\s)!?(?:grid-cols-|\[grid(?:-template(?:-columns)?)?:)/.test(className ?? "");
  const c = { ...values, base: values.base ?? (container ? 1 as const : 4 as const) };
  const trackStyle: Record<string, string> = {};
  const variable = container
    ? ["grid-cols-(--ptry-cols)", "@min-[42rem]/ptry-grid:grid-cols-(--ptry-cols-md)", "@min-[56rem]/ptry-grid:grid-cols-(--ptry-cols-lg)"]
    : ["grid-cols-(--ptry-cols)", "md:grid-cols-(--ptry-cols-md)", "lg:grid-cols-(--ptry-cols-lg)"];
  const trackClasses = points.map((at, index) => {
    const value = c[at];
    if (!value) return;
    if (typeof value === "number") return columnsByScope[scope(index, !!container)][value - 1];
    trackStyle["--ptry-cols" + (index ? "-" + at : "")] = value;
    return variable[index];
  });
  const respondTo = container ? "container" : "viewport";
  // Let the same CSS query report the active preset to the inspector.
  const preset = !unknown && !cascade;
  const baseCount = typeof c.base === "number" ? c.base : 1;
  const mdCount = typeof c.md === "number" ? c.md : baseCount;
  const lgCount = typeof c.lg === "number" ? c.lg : mdCount;
  const counts: Counts = [baseCount, mdCount, lgCount];
  const gaps = gapProps(gap, columnGap, rowGap, respondTo, "md");
  const classes = cn(
    "grid min-w-0",
    preset && (container
      ? "[--ptry-grid-at:0] @min-[42rem]/ptry-grid:[--ptry-grid-at:1] @min-[56rem]/ptry-grid:[--ptry-grid-at:2]"
      : "[--ptry-grid-at:0] md:[--ptry-grid-at:1] lg:[--ptry-grid-at:2]"),
    !ownsBase && trackClasses,
    gaps.className,
    layoutClass("align", align, respondTo),
    layoutClass("place", justifyItems, respondTo),
    boundary?.inner ?? className,
  );
  const grid = <div data-slot="grid" data-space-sections="" data-grid-cascade={cascade || undefined} data-grid-tracks={preset ? counts.join(" ") : undefined} data-responsive={container ? "container" : undefined} className={classes} {...props} style={{ ...gaps.style, ...trackStyle, ...(boundary?.gridStyle ?? props.style) }} />;
  const info: TrackInfo = {
    local: !!container, counts: unknown ? "custom" : cascade ? "cascade" : counts,
  };
  return <LocalTracks.Provider value={info}>
    {container ? <div hidden={props.hidden} className={cn("@container/ptry-grid min-w-0", boundary?.outer, containerClassName)}
      style={{ ...boundary?.frame, ...containerStyle }}>{grid}</div> : grid}
  </LocalTracks.Provider>;
}

export interface GridItemProps extends React.ComponentProps<"div"> {
  span?: Responsive<Columns | "full">;
  containerSpan?: Responsive<Twelfths>;
  /** Logical grid line, starting at 1. Use auto to resume normal placement. */
  start?: Responsive<Columns | "auto">;
  rowSpan?: Responsive<Columns>;
  /** Share the parent's occupied column lines and column gaps with children. */
  subgrid?: boolean;
}

export function GridItem({ span, containerSpan, start, rowSpan, subgrid, className, ...props }: GridItemProps) {
  const context = React.useContext(LocalTracks);
  const counts = context?.counts;
  const local = context?.local ?? (containerSpan !== undefined);
  const cssTracks = counts === "custom" || counts === "cascade";
  const full = containerSpan === undefined ? span === "full" : cssTracks && containerSpan === 12;
  const dynamic = counts === "cascade" && typeof containerSpan === "number" && !full;
  const sizes = typeof containerSpan === "number"
    ? cssTracks ? undefined : fraction(containerSpan, counts ?? defaultTracks)
    : containerSpan ?? (typeof span === "object" ? span : { base: span });
  const starts = typeof start === "object" ? start : { base: start };
  const heights = typeof rowSpan === "object" ? rowSpan : { base: rowSpan };
  const vars: Record<string, string | number> = {};
  if (dynamic) vars["--ptry-fraction"] = containerSpan;
  const classes: string[] = [];
  const occupied: Columns[] = [];
  const responsiveFull = containerSpan === undefined && typeof span === "object" && Object.values(span).includes("full");
  let line: Columns | "auto" = "auto", size: Columns | "full" = full ? "full" : 1;
  for (const [i, at] of points.entries()) {
    const index = scope(i, local);
    const suffix = i ? "-" + at : "";
    size = sizes?.[at] ?? size;
    line = starts[at] ?? line;
    if (heights[at]) {
      vars["--ptry-rows" + suffix] = heights[at];
      classes.push(rows[index]);
    }
    // Write both ends together. A later responsive span otherwise resets an
    // earlier explicit start, since grid-column is a shorthand.
    if ((start !== undefined || responsiveFull) && (!i || starts[at] || sizes?.[at])) {
      const width = dynamic ? "round(up, calc(var(--ptry-tracks, 1) * var(--ptry-fraction) / 12), 1)" : size;
      vars["--ptry-placement" + suffix] = size === "full" ? (line === "auto" ? 1 : line) + " / -1" : line + " / span " + width;
      classes.push(placement[index]);
    } else if (sizes?.[at] && size !== "full") classes.push(spansByScope[index][size - 1]);
    if (subgrid) occupied.push(size === "full"
      ? counts && !cssTracks ? (counts[i] - (line === "auto" ? 1 : line) + 1) as Columns : 1
      : size);
  }
  const item = <div data-slot="grid-item" data-grid-fraction={(dynamic && start === undefined) || undefined}
    className={cn("min-w-0", full && start === undefined && "col-span-full", classes,
      subgrid && "grid grid-cols-subgrid", className)}
    {...props} style={{ ...vars, ...props.style } as React.CSSProperties} />;
  if (!subgrid) return item;
  const unknown = dynamic || (cssTracks && (full || responsiveFull)) || props.style?.gridColumn ||
    props.style?.gridColumnEnd || props.style?.gridColumnStart || props.style?.gridArea || /(?:^|:|\s)!?col-/.test(className ?? "");
  return <LocalTracks.Provider value={{ local, counts: unknown ? "custom" : [occupied[0], occupied[1], occupied[2]] }}>
    {item}
  </LocalTracks.Provider>;
}
