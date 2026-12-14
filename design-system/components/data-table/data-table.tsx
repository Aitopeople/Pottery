import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const defaultLabels = {
  selectAll: "Select all rows",
  selectRow: (id: string) => `Select ${id}`,
  /** Read by screen readers while `loading` shows skeleton rows. */
  loading: "Loading rows",
};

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
  align?: "left" | "right";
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
  selectable?: boolean;
  selected?: string[];
  /** Starting selection when the table manages subsequent changes. */
  defaultSelected?: string[];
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
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  "aria-label"?: string;
  className?: string;
}

/** The sort after one press on a column's header: first direction, the other one, then none. */
export function nextSort(current: DataTableSort | null, key: string, first: DataTableSortDirection = "asc"): DataTableSort | null {
  if (!current || current.key !== key) return { key, direction: first };
  if (current.direction === first) return { key, direction: first === "asc" ? "desc" : "asc" };
  return null;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

const isMissing = (v: unknown) => v === null || v === undefined || v === "";

/** Two present values: dates and numbers by size, everything else as text in natural order ("A-2" before "A-10"). */
function compareValues(a: unknown, b: unknown): number {
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  return collator.compare(String(a), String(b));
}

/** Rows in client mode: sorted by the column's `sortValue` (or `row[key]`), missing values last in either direction. */
function sortRows<T>(rows: T[], columns: DataTableColumn<T>[], sort: DataTableSort | null): T[] {
  const col = sort && columns.find((c) => c.key === sort.key && c.sortable);
  if (!sort || !col) return rows;
  const value = col.sortValue ?? ((row: T) => (row as Record<string, unknown>)[col.key] as string | number | Date | null | undefined);
  const sign = sort.direction === "asc" ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, v: value(row) }))
    .sort((a, b) => {
      const missingA = isMissing(a.v);
      const missingB = isMissing(b.v);
      if (missingA || missingB) return missingA === missingB ? a.index - b.index : missingA ? 1 : -1;
      return sign * compareValues(a.v, b.v) || a.index - b.index;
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

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  selectable,
  empty = "No data",
  defaultSort = null,
  loading = false,
  loadingRows,
  labels,
  className,
  ...props
}: DataTableProps<T>) {
  const l = { ...defaultLabels, ...labels };
  const [innerSelected, setInnerSelected] = React.useState<string[]>(props.defaultSelected ?? []);
  const selected = props.selected ?? innerSelected;
  const setSelected = (ids: string[]) => {
    setInnerSelected(ids);
    props.onSelectedChange?.(ids);
  };

  // Controlled (`sort` passed, even as null): the rows arrive in order. Client mode: the table keeps and applies the sort.
  const controlledSort = props.sort !== undefined;
  const [innerSort, setInnerSort] = React.useState<DataTableSort | null>(defaultSort);
  const sort = controlledSort ? (props.sort ?? null) : innerSort;
  const setSort = (next: DataTableSort | null) => {
    if (!controlledSort) setInnerSort(next);
    props.onSortChange?.(next);
  };
  const shown = React.useMemo(() => (controlledSort ? rows : sortRows(rows, columns, innerSort)), [controlledSort, rows, columns, innerSort]);

  const ids = shown.map(getRowId);
  const allChecked = ids.length > 0 && ids.every((id) => selected.includes(id));
  const someChecked = !allChecked && ids.some((id) => selected.includes(id));
  const colSpan = columns.length + (selectable ? 1 : 0);
  const skeletonRows = Math.max(1, loadingRows ?? (shown.length || 5));

  return (
    <Table density={props.density} overflowMode={props.overflowMode} aria-label={props["aria-label"]} aria-busy={loading || undefined} className={className}>
      <TableHeader>
        <TableRow>
          {selectable && (
            <TableHead className="cn-select-cell">
              <Checkbox
                aria-label={l.selectAll}
                checked={allChecked}
                indeterminate={someChecked}
                disabled={loading || props.selectionDisabled}
                onCheckedChange={(checked) => setSelected(checked ? [...new Set([...selected, ...ids])] : selected.filter(id => !ids.includes(id)))}
              />
            </TableHead>
          )}
          {columns.map((col) => {
            const direction = sort?.key === col.key ? sort.direction : null;
            return (
              <TableHead
                key={col.key}
                align={col.align === "right" ? "right" : undefined}
                aria-sort={col.sortable && direction ? (direction === "asc" ? "ascending" : "descending") : undefined}
                className={cn(col.align === "right" && "cn-numeric", col.className)}
              >
                {col.sortable ? (
                  <button
                    type="button"
                    data-slot="data-table-sort"
                    className={cn("cn-sort-button", col.align === "right" && "cn-sort-button-right")}
                    onClick={() => setSort(nextSort(sort, col.key, col.sortFirst))}
                  >
                    {col.header}
                    <SortIcon direction={direction} />
                  </button>
                ) : (
                  col.header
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
                <TableCell className="cn-select-cell">
                  <Skeleton className="cn-skeleton-check" />
                </TableCell>
              )}
              {columns.map((col, c) => (
                <TableCell key={col.key} align={col.align === "right" ? "right" : undefined} className={col.className}>
                  {i === 0 && c === 0 && <span className="sr-only">{l.loading}</span>}
                  <div className="cn-skeleton-line">
                    <Skeleton className={cn("cn-skeleton", col.align === "right" && "cn-skeleton-right")} />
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
          shown.map((row) => {
            const id = getRowId(row);
            const isSelected = selectable && selected.includes(id);
            return (
              <TableRow key={id} selected={isSelected}>
                {selectable && (
                  <TableCell className="cn-select-cell">
                    <Checkbox
                      aria-label={l.selectRow(id)}
                      checked={isSelected}
                      disabled={props.selectionDisabled}
                      onCheckedChange={(checked) => setSelected(checked ? [...selected, id] : selected.filter((s) => s !== id))}
                    />
                  </TableCell>
                )}
                {columns.map((col) => (
                  <TableCell key={col.key} align={col.align === "right" ? "right" : undefined} className={cn(col.align === "right" && "cn-numeric", col.className)}>
                    {col.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
