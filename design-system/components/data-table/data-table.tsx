import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLabels, useLocale } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  details: (id: string) => `Details for ${id}`,
  resize: (label: string) => `Resize ${label}`,
  selectAll: "Select all rows",
  selectRow: (id: string) => `Select ${id}`,
  /** Read by screen readers while `loading` shows skeleton rows. */
  loading: "Loading rows",
  /** Shown in place of the rows when there are none, unless `empty` is passed. */
  empty: "No data",
};
const koreanLabels: typeof defaultLabels = {
  details: (id) => `${id} 추가 정보`,
  resize: (label) => `${label} 너비 조절`,
  selectAll: "전체 선택",
  selectRow: (id) => `${id} 선택`,
  loading: "행을 불러오는 중",
  empty: "데이터가 없어요",
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

export type DataTableSortDirection = "asc" | "desc";

/** The column a table is sorted by. The same shape as `TableSort` in `@/lib/table-query`. */
export interface DataTableSort {
  key: string;
  direction: DataTableSortDirection;
}

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  align?: "start" | "end" | "left" | "center" | "right";
  /** For a dedicated control track. Budget the full target width, including zoom. */
  control?: boolean;
  /** CSS pixels. An explicit width takes precedence over flex. */
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  flex?: number;
  overflowMode?: React.ComponentProps<typeof Table>["overflowMode"];
  sticky?: "start" | "end";
  hidden?: boolean;
  resizable?: boolean;
  /** Accessible column name when header is a custom element. */
  label?: string;
  className?: string;
  /** The header becomes a button that sorts by this column, and says how the table is sorted (`aria-sort`). */
  sortable?: boolean;
  /** The direction the first press sorts in. Newest first reads better for dates and amounts: `"desc"`. Default `"asc"`. */
  sortFirst?: DataTableSortDirection;
  /** Client mode only: the value rows are compared by. Defaults to `row[key]`. */
  sortValue?: (row: T) => string | number | Date | null | undefined;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  layout?: "auto" | "fixed";
  stickyHeader?: boolean;
  maxHeight?: React.CSSProperties["maxHeight"];
  reserveRows?: number;
  columnWidths?: Record<string, number>;
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  renderExpandedRow?: (row: T) => React.ReactNode;
  canExpand?: (row: T) => boolean;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  selectable?: boolean;
  selected?: string[];
  /** Starting selection when the table manages subsequent changes. */
  defaultSelected?: string[];
  surface?: React.ComponentProps<typeof Table>["surface"];
  highlightOnHover?: boolean;
  density?: React.ComponentProps<typeof Table>["density"];
  overflowMode?: React.ComponentProps<typeof Table>["overflowMode"];
  onSelectedChange?: (ids: string[]) => void;
  /** Keep the selection visible while a bulk action is in flight. */
  selectionDisabled?: boolean;
  /**
   * The sort, controlled: the table shows `rows` in the order given, so the server (or the page) sorts them.
   * `null` for none. Leave it out for client mode, where the table sorts `rows` itself.
   */
  sort?: DataTableSort | null;
  /** Client mode: the sort the table starts with. */
  defaultSort?: DataTableSort | null;
  /** Called with the next sort when a `sortable` header is pressed: the column's first direction, the other one, then none. */
  onSortChange?: (sort: DataTableSort | null) => void;
  /** Rows are on their way: skeleton rows stand in their place, in the table's own size, and the table is `aria-busy`. */
  loading?: boolean;
  /** How many skeleton rows `loading` shows. Defaults to the number of rows shown now, or 5 when there are none. */
  loadingRows?: number;
  empty?: React.ReactNode;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  "aria-label"?: string;
  classNames?: Partial<Record<"head" | "sort" | "row" | "cell" | "expand" | "detail", string>>;
  className?: string;
}

/** The sort after one press on a column's header: first direction, the other one, then none. */
export function nextSort(current: DataTableSort | null, key: string, first: DataTableSortDirection = "asc"): DataTableSort | null {
  if (!current || current.key !== key) return { key, direction: first };
  if (current.direction === first) return { key, direction: first === "asc" ? "desc" : "asc" };
  return null;
}

/** In the page's language: the browser's own would order the same rows differently for each person. */
const collator = (locale: string) => new Intl.Collator(locale, { numeric: true, sensitivity: "base" });

/** NaN and an invalid date compare as neither larger nor smaller, which would scramble the rows around them. */
const isMissing = (v: unknown) => v === null || v === undefined || v === "" || Number.isNaN(v instanceof Date ? v.getTime() : v);

/** Two present values: dates and numbers by size, everything else as text in natural order ("A-2" before "A-10"). */
function compareValues(a: unknown, b: unknown, text: Intl.Collator): number {
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  return text.compare(String(a), String(b));
}

/** Rows in client mode: sorted by the column's `sortValue` (or `row[key]`), missing values last in either direction. */
function sortRows<T>(rows: T[], columns: DataTableColumn<T>[], sort: DataTableSort | null, locale: string): T[] {
  const col = sort && columns.find((c) => c.key === sort.key && c.sortable);
  if (!sort || !col) return rows;
  const value = col.sortValue ?? ((row: T) => (row as Record<string, unknown>)[col.key] as string | number | Date | null | undefined);
  const text = collator(locale);
  const sign = sort.direction === "asc" ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, v: value(row) }))
    .sort((a, b) => {
      const missingA = isMissing(a.v);
      const missingB = isMissing(b.v);
      if (missingA || missingB) return missingA === missingB ? a.index - b.index : missingA ? 1 : -1;
      return sign * compareValues(a.v, b.v, text) || a.index - b.index;
    })
    .map((x) => x.row);
}

function SortIcon({ direction }: { direction: DataTableSortDirection | null }) {
  return (
    <svg className={direction ? "cn-sort-icon-active" : "cn-sort-icon"} width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {direction !== "desc" && <path d="m3.5 5 2.5-2.5L8.5 5" />}
      {direction !== "asc" && <path d="m3.5 7 2.5 2.5L8.5 7" />}
    </svg>
  );
}

/** Allocate remaining space by weight. A bound freezes that track before redistributing the rest. */
function tracks<T>(columns: DataTableColumn<T>[], available: number, widths: Record<string, number>) {
  const items = columns.map(col => {
    const min = Math.max(32, col.minWidth ?? Math.min(col.width ?? 128, 128));
    const max = Math.max(min, col.maxWidth ?? (col.resizable ? Math.max(2048, col.width ?? 0) : Infinity));
    const override = Object.hasOwn(widths, col.key) ? widths[col.key] : undefined;
    const size = Math.max(min, Math.min(max, override ?? col.width ?? min));
    const weight = override == null && col.width == null ? Math.max(0, col.flex ?? 1) : 0;
    return { min, max, size, weight };
  });
  let free = available - items.reduce((sum, item) => sum + item.size, 0);
  while (free > 0.01) {
    const open = items.filter(item => item.weight > 0 && item.size < item.max);
    if (!open.length) break;
    const total = open.reduce((sum, item) => sum + item.weight, 0);
    const unit = free / total;
    for (const item of open) {
      const grow = Math.min(item.max - item.size, unit * item.weight);
      item.size += grow;
      free -= grow;
    }
  }
  return items;
}

function ResizeHandle({ track, label, change }: {
  track: ReturnType<typeof tracks>[number];
  label: string;
  change: (width?: number) => void;
}) {
  const handle = React.useRef<HTMLSpanElement>(null);
  const drag = React.useRef<{ x: number; width: number } | null>(null);
  const direction = (el: HTMLElement) => getComputedStyle(el).direction === "rtl" ? -1 : 1;
  const { size, min, max } = track;
  React.useLayoutEffect(() => {
    if (!drag.current && handle.current === document.activeElement) {
      handle.current?.scrollIntoView?.({ inline: "nearest", block: "nearest" });
    }
  }, [size]);
  const resize = (next: number) => change(Math.max(min, Math.min(max, Math.round(next))));
  return (
    <span ref={handle} role="separator" tabIndex={0} className="cn-resize" aria-orientation="vertical"
      aria-label={label} aria-valuenow={Math.round(size)} aria-valuemin={min} aria-valuemax={max}
      onDoubleClick={() => change()}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, width: size };
      }}
      onPointerMove={e => {
        if (drag.current && e.currentTarget.hasPointerCapture(e.pointerId)) {
          resize(drag.current.width + (e.clientX - drag.current.x) * direction(e.currentTarget));
        }
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={e => {
        const step = direction(e.currentTarget) * (e.shiftKey ? 32 : 8);
        if (e.key === "ArrowLeft") resize(size - step);
        else if (e.key === "ArrowRight") resize(size + step);
        else if (e.key === "Home") resize(min);
        else if (e.key === "End") resize(max);
        else if (e.key === "Enter") change();
        else return;
        e.preventDefault();
      }}
    />
  );
}

function useContainer(fixed: boolean) {
  const ref = React.useRef<HTMLTableElement>(null);
  const [available, setAvailable] = React.useState(0);
  React.useLayoutEffect(() => {
    const container = ref.current?.parentElement;
    if (!container || !fixed) return;
    const measure = () => setAvailable(container.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    measure();
    return () => observer.disconnect();
  }, [fixed]);
  return { ref, available };
}

// Reuse inactive controls during row selection and sorting. Changing a label,
// checked value, disabled state or cell content still renders that cell.
const ValueCell = React.memo(TableCell);
const SelectionCell = React.memo(function SelectionCell({ id, label, checked, disabled, change }: {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  change: (id: string, checked: boolean) => void;
}) {
  return (
    <TableCell data-control="" align="center" className="cn-select-cell">
      <div className="cn-select-control">
        <Checkbox aria-label={label} checked={checked} disabled={disabled} onCheckedChange={next => change(id, next)} />
      </div>
    </TableCell>
  );
});

export function DataTable<T>({
  columns: definitions,
  rows,
  getRowId,
  selectable,
  empty: emptyContent,
  defaultSort = null,
  loading = false,
  loadingRows,
  labels,
  className,
  ...props
}: DataTableProps<T>) {
  const l = useLabels(allLabels, labels);
  const locale = useLocale();
  const empty = emptyContent === undefined ? l.empty : emptyContent;
  const uid = React.useId();
  const columns = React.useMemo(() => definitions.filter(col => !col.hidden), [definitions]);
  const fixed = props.layout ? props.layout === "fixed" : columns.some(col =>
    col.width != null || col.minWidth != null || col.maxWidth != null || col.flex != null || col.resizable || col.sticky);
  const { ref, available } = useContainer(fixed);
  const [internalWidths, setWidths] = React.useState<Record<string, number>>({});
  const widths = props.columnWidths ?? internalWidths;
  const changeWidth = (key: string, value?: number) => {
    const next = { ...widths };
    if (value === undefined) delete next[key];
    else next[key] = value;
    if (!props.columnWidths) setWidths(next);
    props.onColumnWidthsChange?.(next);
  };
  const [open, setOpen] = React.useState(props.defaultExpanded ?? []);
  const expanded = props.expanded ?? open;
  const toggle = (id: string) => {
    const next = expanded.includes(id) ? expanded.filter(key => key !== id) : [...expanded, id];
    if (!props.expanded) setOpen(next);
    props.onExpandedChange?.(next);
  };
  const controls = Number(!!selectable) + Number(!!props.renderExpandedRow);
  const sizes = tracks(columns, available - controls * 48, widths);
  const width = sizes.reduce((sum, item) => sum + item.size, controls * 48);
  // Keep any one unpinned track readable, including after a column resize.
  const pinned = columns.reduce((sum, col, i) => sum + (col.sticky ? sizes[i]!.size : 0), 0);
  const readable = columns.reduce((max, col, i) => col.sticky ? max : Math.max(max, sizes[i]!.size), 128);
  const pins = columns.map((col, index): React.CSSProperties | undefined => {
    if (!fixed || !col.sticky || pinned + readable > available) return;
    const offset = columns.reduce((sum, other, i) =>
      other.sticky === col.sticky && (col.sticky === "start" ? i < index : i > index)
        ? sum + sizes[i]!.size : sum, 0);
    return { position: "sticky", [col.sticky === "start" ? "insetInlineStart" : "insetInlineEnd"]: offset };
  });
  const [innerSelected, setInnerSelected] = React.useState<string[]>(props.defaultSelected ?? []);
  const selected = props.selected ?? innerSelected;
  const setSelected = (ids: string[]) => {
    setInnerSelected(ids);
    props.onSelectedChange?.(ids);
  };

  const latest = React.useRef({ selected, setSelected });
  React.useLayoutEffect(() => { latest.current = { selected, setSelected }; });
  const changeSelection = React.useCallback((id: string, checked: boolean) => {
    const { selected, setSelected } = latest.current;
    setSelected(checked ? [...selected, id] : selected.filter(s => s !== id));
  }, []);

  // Controlled (`sort` passed, even as null): the rows arrive in order. Client mode: the table keeps and applies the sort.
  const controlledSort = props.sort !== undefined;
  const [innerSort, setInnerSort] = React.useState<DataTableSort | null>(defaultSort);
  const sort = controlledSort ? (props.sort ?? null) : innerSort;
  const setSort = (next: DataTableSort | null) => {
    if (!controlledSort) setInnerSort(next);
    props.onSortChange?.(next);
  };
  const shown = React.useMemo(() => (controlledSort ? rows : sortRows(rows, definitions, innerSort, locale)), [controlledSort, rows, definitions, innerSort, locale]);

  const ids = shown.map(row => getRowId(row));
  const selectedIds = new Set(selected);
  const expandedIds = new Set(expanded);
  const selectPage = (checked: boolean) => {
    const page = new Set(ids);
    setSelected(checked ? [...new Set([...selected, ...page])] : selected.filter(id => !page.has(id)));
  };
  const allChecked = ids.length > 0 && ids.every((id) => selectedIds.has(id));
  const someChecked = !allChecked && ids.some((id) => selectedIds.has(id));
  const colSpan = Math.max(1, columns.length + controls);
  const skeletonRows = Math.max(1, loadingRows ?? (shown.length || 5));

  return (
    <Table ref={ref} surface={props.surface} layout={fixed ? "fixed" : "auto"} reserveRows={props.reserveRows} stickyHeader={props.stickyHeader} maxHeight={props.maxHeight}
      style={fixed ? { width } : undefined}
      density={props.density} overflowMode={props.overflowMode ?? (fixed ? "truncate" : "wrap")} aria-label={props["aria-label"]} aria-busy={loading || undefined} className={className}>
      {fixed && (
        <colgroup>
          {selectable && <col style={{ width: 48 }} />}
          {props.renderExpandedRow && <col style={{ width: 48 }} />}
          {columns.map((col, i) => <col key={col.key} style={{ width: sizes[i]!.size }} />)}
        </colgroup>
      )}
      <TableHeader>
        <TableRow>
          {selectable && (
            <TableHead data-control="" align="center" className="cn-select-cell">
              <div className="cn-select-control">
                <Checkbox
                  aria-label={l.selectAll}
                  checked={allChecked}
                  indeterminate={someChecked}
                  disabled={loading || !ids.length || props.selectionDisabled}
                  onCheckedChange={selectPage}
                />
              </div>
            </TableHead>
          )}
          {props.renderExpandedRow && <TableHead aria-hidden="true" data-control="" align="center" className="cn-detail-cell" />}
          {columns.map((col, i) => {
            const direction = sort?.key === col.key ? sort.direction : null;
            return (
              <TableHead
                key={col.key}
                data-control={col.control || undefined}
                align={col.align}
                style={pins[i]}
                aria-sort={col.sortable && direction ? (direction === "asc" ? "ascending" : "descending") : undefined}
                data-resizable={fixed && col.resizable || undefined}
                className={cn((col.align === "right" || col.align === "end") && "cn-numeric", props.classNames?.head, col.className)}
              >
                {col.sortable ? (
                  <button
                    type="button"
                    data-slot="data-table-sort"
                    className={cn("cn-sort-button", (col.align === "right" || col.align === "end") && "cn-sort-button-right", props.classNames?.sort)}
                    onClick={() => setSort(nextSort(sort, col.key, col.sortFirst))}
                  >
                    {col.header}
                    <SortIcon direction={direction} />
                  </button>
                ) : (
                  col.header
                )}
                {fixed && col.resizable && (
                  <ResizeHandle track={sizes[i]!} label={l.resize(col.label ?? (typeof col.header === "string" ? col.header : col.key))}
                    change={value => changeWidth(col.key, value)} />
                )}
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          Array.from({ length: skeletonRows }, (_, i) => (
            <TableRow key={`loading-${i}`} data-loading="">
              {selectable && (
                <TableCell data-control="" align="center" className="cn-select-cell">
                  <Skeleton className="cn-skeleton-check" />
                </TableCell>
              )}
              {props.renderExpandedRow && <TableCell data-control="" align="center" className="cn-detail-cell" />}
              {columns.map((col, c) => (
                <TableCell key={col.key} data-control={col.control || undefined} style={pins[c]} align={col.align} className={col.className}>
                  {i === 0 && c === 0 && <span className="sr-only">{l.loading}</span>}
                  <div className="cn-skeleton-line">
                    <Skeleton className={cn("cn-skeleton", col.align === "right" && "cn-skeleton-right", col.align === "end" && "ms-auto")} />
                  </div>
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : shown.length === 0 ? (
          <TableRow>
            <TableCell colSpan={colSpan} align="center" className="cn-empty">
              <span className="cn-empty-text">{empty}</span>
            </TableCell>
          </TableRow>
        ) : (
          shown.map((row, index) => {
            const id = ids[index]!;
            const isSelected = !!selectable && selectedIds.has(id);
            const expandable = !!props.renderExpandedRow && (props.canExpand?.(row) ?? true);
            const visible = expandable && expandedIds.has(id);
            const detailId = uid + "-" + encodeURIComponent(id);
            return (
              <React.Fragment key={id}>
                <TableRow className={props.classNames?.row} selected={isSelected} highlightOnHover={props.highlightOnHover}>
                  {selectable && (
                    <SelectionCell id={id} label={l.selectRow(id)} checked={isSelected}
                      disabled={props.selectionDisabled} change={changeSelection} />
                  )}
                  {props.renderExpandedRow && (
                    <TableCell data-control="" align="center" className="cn-detail-cell">
                      {expandable && (
                        <button type="button" className={cn("cn-expand", props.classNames?.expand)} aria-expanded={visible}
                          aria-controls={visible ? detailId : undefined} aria-label={l.details(id)} onClick={() => toggle(id)}>
                          <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d={visible ? "M3 10l5-5 5 5" : "M3 6l5 5 5-5"} />
                          </svg>
                        </button>
                      )}
                    </TableCell>
                  )}
                  {columns.map((col, i) => (
                    <ValueCell key={col.key} data-control={col.control || undefined} style={pins[i]} overflowMode={col.overflowMode} align={col.align} className={cn((col.align === "right" || col.align === "end") && "cn-numeric", props.classNames?.cell, col.className)}>
                      {col.cell(row)}
                    </ValueCell>
                  ))}
                </TableRow>
                {visible && (
                  <TableRow id={detailId}>
                    <TableCell colSpan={colSpan} overflowMode="wrap"><div className={cn("cn-detail", props.classNames?.detail)}>{props.renderExpandedRow?.(row)}</div></TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
