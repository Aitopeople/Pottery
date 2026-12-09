import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/ui/data-table";
import { sample } from "@/lib/sample";

export interface RecordTableProps<T> {
  /** The table's name for screen readers: what the rows are. */
  label: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Turn selection on only when BulkActions has something to do with the selected rows. */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** The sort the rows arrive in, from the list's query; `null` for the loader's own order. */
  sort: DataTableSort | null;
  /** A `sortable` header was pressed: put the next sort in the query, and the loader answers with the rows in that order. */
  onSortChange: (sort: DataTableSort | null) => void;
  /** Rows are on their way (the first load, or a new page, sort or search): skeleton rows of the table's own size. */
  loading?: boolean;
  /** How many skeleton rows the first load shows: one page's worth, so the pagination does not jump. */
  loadingRows?: number;
  /** What a screen reader hears in the table while it loads: "Loading …" with the records' name. */
  loadingLabel: string;
}

/**
 * The records, one row each, in DataTable's server mode: the table shows the rows in the order they arrive
 * and asks for another order through `onSortChange`. It is only rendered with rows (or while they load): an
 * empty list is ListEmpty, outside the table, so the message is not squeezed into a cell under column headers
 * that describe nothing. The table scrolls sideways in its own container when its columns do not fit.
 */
export function RecordTable<T>({ label, columns, rows, getRowId, selected, onSelectedChange, sort, onSortChange, loading, loadingRows, loadingLabel }: RecordTableProps<T>) {
  return (
    <DataTable
      aria-label={label}
      labels={sample({
        en: { selectAll: "Select all on this page", selectRow: (id: string) => `Select ${id}`, loading: loadingLabel },
        ko: { selectAll: "이 페이지 전체 선택", selectRow: (id: string) => `${id} 선택`, loading: loadingLabel },
      })}
      columns={columns}
      rows={rows}
      getRowId={getRowId}
      selectable={onSelectedChange !== undefined}
      selected={selected}
      onSelectedChange={onSelectedChange}
      sort={sort}
      onSortChange={onSortChange}
      loading={loading}
      loadingRows={loadingRows}
    />
  );
}
