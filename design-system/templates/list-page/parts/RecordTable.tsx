import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { sample } from "@/lib/sample";

export interface RecordTableProps<T> {
  /** The table's name for screen readers: what the rows are ("Orders"). */
  label: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Turn selection on only when BulkActions has something to do with the selected rows. */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
}

/**
 * The records, one row each. It is only rendered with rows: an empty list is ListEmpty, outside the
 * table, so the message is not squeezed into a cell under column headers that describe nothing.
 * The table scrolls sideways in its own container when its columns do not fit.
 */
export function RecordTable<T>({ label, columns, rows, getRowId, selected, onSelectedChange }: RecordTableProps<T>) {
  return (
    <DataTable
      aria-label={label}
      labels={sample({
        en: { selectAll: "Select all on this page", selectRow: (id: string) => `Select ${id}` },
        ko: { selectAll: "이 페이지 전체 선택", selectRow: (id: string) => `${id} 선택` },
      })}
      columns={columns}
      rows={rows}
      getRowId={getRowId}
      selectable={onSelectedChange !== undefined}
      selected={selected}
      onSelectedChange={onSelectedChange}
    />
  );
}
