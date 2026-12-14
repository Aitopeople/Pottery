import { useState } from "react";
import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/ui/data-table";
import { formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";

/** Omitting the page preserves the original cross-page selection behavior. */
export function useRecordSelection(page?: { query: unknown; ids: string[]; refreshing?: boolean }) {
  const scope = page ? JSON.stringify(page.query) : "";
  const [selection, setSelection] = useState<{ scope: string; ids: string[] }>({ scope, ids: [] });
  const visible = page && !page.refreshing && new Set(page.ids);
  // Prune during render so a removed row cannot be acted on or silently selected again.
  const selected = scope !== selection.scope ? [] : visible ? selection.ids.filter(id => visible.has(id)) : selection.ids;
  const setSelected = (ids: string[]) => setSelection({ scope, ids });
  if (selection.scope !== scope || selected.length !== selection.ids.length) setSelected(selected);
  return { selected: page?.refreshing ? [] : selected, setSelected };
}

export function selectedTotal(amounts: number[]) {
  const amount = formatMoney(amounts.reduce((sum, value) => sum + value, 0));
  return sample({ en: `Selected (${amounts.length}) · ${amount}`, ko: `선택한 항목 ${amounts.length}개 · ${amount}` });
}

export function selectionLabels() {
  return sample({
    en: { selectAll: "Select all on this page", selectRow: (id: string) => `Select ${id}` },
    ko: { selectAll: "이 페이지 전체 선택", selectRow: (id: string) => `${id} 선택` },
  });
}

export interface RecordTableProps<T> {
  /** The table's name for screen readers: what the rows are. */
  label: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Turn selection on only when BulkActions has something to do with the selected rows. */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Keep the selection visible while a bulk action is in flight. */
  selectionDisabled?: boolean;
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
export function RecordTable<T>({ label, columns, rows, getRowId, selected, onSelectedChange, selectionDisabled, sort, onSortChange, loading, loadingRows, loadingLabel }: RecordTableProps<T>) {
  return (
    <div className="min-w-0 rounded-md border border-line">
      <p className="hidden border-b border-line bg-surface-subtle px-md py-xs text-body-sm text-fg-subtle [div:has(>[data-scrollable])>&]:block">
        {sample({ en: "Scroll sideways for more columns", ko: "옆으로 스크롤하면 더 많은 열을 볼 수 있어요" })}
      </p>
      <DataTable
        aria-label={label}
        labels={{ ...selectionLabels(), loading: loadingLabel }}
        columns={columns}
        rows={rows}
        getRowId={getRowId}
        selectable={onSelectedChange !== undefined}
        selected={selected}
        onSelectedChange={onSelectedChange}
        selectionDisabled={selectionDisabled}
        sort={sort}
        onSortChange={onSortChange}
        loading={loading}
        loadingRows={loadingRows}
      />
    </div>
  );
}
