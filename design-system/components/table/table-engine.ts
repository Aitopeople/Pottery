import * as React from "react";
import { tableFeatures, constructTable, type TableOptions, type ColumnDef, type RowSelectionState } from "@tanstack/table-core";
import { storeReactivityBindings } from "@tanstack/table-core/store-reactivity-bindings";
import { useFeatureState } from "./table-presentation";
import type { TableColumn, RecordProps, TableSort, Expansion, Sorting, Selection, Ordering } from "./table-types";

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

// Only the imported descriptors register a feature. All calls into optional
// APIs below are guarded by the corresponding descriptor.
type Features = { coreReactivityFeature: ReturnType<typeof storeReactivityBindings> } & Sorting["features"] & Selection<unknown>["features"] & Ordering["features"] & Expansion<unknown>["features"];

// Normalize values at the accessor boundary so TanStack can break ties on
// subsequent keys and put missing values last in either direction.
type Entry<T> = { item: T };
function engineColumns<T>(definitions: TableColumn<T>[], locale: string): ColumnDef<Features, Entry<T>>[] {
  const text = collator(locale);
  return definitions.map(col => ({
    id: col.key,
    enableSorting: !!col.sortable,
    sortDescFirst: col.sortFirst === "desc",
    sortUndefined: "last",
    accessorFn: ({ item: row }: Entry<T>) => {
      const value = col.sortValue ? col.sortValue(row) : (row as Record<string, unknown>)[col.key];
      return isMissing(value) ? undefined : value;
    },
    sortFn: (a, b, id) => compareValues(a.getValue(id), b.getValue(id), text),
  }));
}

function orderWithinPins<T>(definitions: TableColumn<T>[], leaves: TableColumn<T>[]) {
  const groups = { start: [] as TableColumn<T>[], center: [] as TableColumn<T>[], end: [] as TableColumn<T>[] };
  for (const col of leaves) groups[col.sticky ?? "center"].push(col);
  const positions = { start: 0, center: 0, end: 0 };
  return definitions.map(col => {
    const group = col.sticky ?? "center";
    return groups[group][positions[group]++]!;
  });
}

export function useTableEngine<T>(props: RecordProps<T>, locale: string) {
  const { columns: definitions, rows, getRowId, selection, sorting: sort, ordering, tree, details } = props;
  const expansion = props.expansion ?? tree?.expansion ?? details?.expansion;
  const features = React.useMemo(() => tableFeatures({
    coreReactivityFeature: storeReactivityBindings(),
    ...sort?.features, ...selection?.features, ...ordering?.features, ...expansion?.features,
  } as Features), [sort?.features, selection?.features, ordering?.features, expansion?.features]);
  const selectable = !!selection;
  const canSelect = selection?.canSelect;
  const canExpand = expansion?.canExpand;
  const getSubRows = tree?.getSubRows;
  const [innerSelected, setInnerSelected] = useFeatureState<string[]>(selection, []);
  const scope = selection?.matching;
  const matching = scope?.value?.queryKey === scope?.queryKey ? scope?.value : undefined;
  const selected = React.useMemo(() => {
    if (!selectable) return [];
    if (!matching) return selection?.state.value ?? innerSelected;
    const excluded = new Set(matching.excluded);
    const ids: string[] = [];
    const visit = (row: T) => {
      const id = getRowId(row);
      if ((canSelect?.(row) ?? true) && !excluded.has(id)) ids.push(id);
      getSubRows?.(row)?.forEach(visit);
    };
    rows.forEach(visit);
    return ids;
  }, [selectable, matching, rows, canSelect, getRowId, selection?.state.value, innerSelected, getSubRows]);
  const setSelected = (ids: string[]) => {
    if (matching && scope) {
      scope.onChange({ ...matching, excluded: scope.exclusions(matching, selected, ids) });
      return;
    }
    if (selection?.state.value === undefined) setInnerSelected(ids);
    selection?.state.onChange?.(ids);
  };
  const rowSelection = React.useMemo<RowSelectionState>(() =>
    Object.fromEntries(selected.map(id => [id, true as const])), [selected]);
  const multi = !!sort?.multiple;
  const [innerSorts, setSorts] = useFeatureState<TableSort[]>(sort, []);
  const sortable = !!sort && sort.enabled !== false;
  const sortKeys = sort?.state.value ?? innerSorts;
  const sorting = React.useMemo(() => {
    const keys = sortable ? sortKeys : [];
    return (multi ? keys : keys.slice(0, 1)).map(key => ({ id: key.key, desc: key.direction === "desc" }));
  }, [sortKeys, sortable, multi]);
  const fields = React.useMemo(() => engineColumns(definitions, locale), [definitions, locale]);
  // Invalidate TanStack's row value cache when a column accessor or locale
  // changes, even if the page keeps the same records.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- these schema inputs invalidate the engine cache even when rows are stable
  const data = React.useMemo(() => rows.map(item => ({ item })), [rows, fields, getSubRows, canExpand, getRowId]);
  const [open, setOpen] = useFeatureState<string[]>(expansion, []);
  const expanded = expansion?.state.value ?? open;
  const branches = React.useMemo(() => Object.fromEntries(expanded.map(id => [id, true])), [expanded]);
  const disclosure = !!(details || getSubRows);
  const [innerOrder, setOrder] = React.useState(ordering?.state.defaultValue ?? []);
  const columnOrder = ordering ? ordering.state.value ?? innerOrder : [];
  const options: TableOptions<Features, Entry<T>> = {
    features, columns: fields, data, getRowId: entry => getRowId(entry.item),
    state: { sorting, rowSelection, columnOrder, expanded: branches },
    getSubRows: getSubRows ? entry => canExpand?.(entry.item) === false
      ? undefined : getSubRows?.(entry.item)?.map(item => ({ item })) : undefined,
    getRowCanExpand: row => (!!details || !!row.subRows.length || !!(props.children && props.expansion)) && (canExpand?.(row.original.item) ?? true),
    autoResetExpanded: false,
    onExpandedChange: update => {
      const next = typeof update === "function" ? update(branches) : update;
      if (next === true) return;
      const ids = Object.keys(next).filter(key => next[key]);
      if (!expansion?.state.value) setOpen(ids);
      expansion?.state.onChange?.(ids);
    },
    onColumnOrderChange: update => {
      const next = typeof update === "function" ? update(columnOrder) : update;
      if (!ordering?.state.value) setOrder(next);
      ordering?.state.onChange?.(next);
    },
    manualSorting: sort?.mode === "server", enableSorting: sortable, enableMultiSort: multi,
    enableRowSelection: row => !!selectable && (canSelect?.(row.original.item) ?? true),
    enableSubRowSelection: false,
    onRowSelectionChange: update => {
      const next = typeof update === "function" ? update(rowSelection) : update;
      setSelected(Object.keys(next));
    },
    onSortingChange: update => {
      const next = typeof update === "function" ? update(sorting) : update;
      const keys = next.map<TableSort>(s => ({ key: s.id, direction: s.desc ? "desc" : "asc" }));
      if (sort?.state.value === undefined) setSorts(keys);
      sort?.state.onChange?.(keys);
    },
  };
  // Only the TanStack instance depends on the feature set. The React tree,
  // keyed cells and all four controlled state slices keep their identities.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- setOptions below updates every other option on the same instance
  const table = React.useMemo(() => constructTable(options), [features]);
  table.setOptions(previous => ({ ...previous, ...options }));
  const shown = table.getRowModel().rows;
  const byKey = new Map(definitions.map(col => [col.key, col]));
  // Reapply restored order only within the current pin groups. Unknown keys
  // from older settings drop out and newly added fields keep their group.
  const leaves = ordering ? table.getAllLeafColumns().map(col => byKey.get(col.id)!) : definitions;
  const ordered = columnOrder.length ? orderWithinPins(definitions, leaves) : definitions;
  const columns = ordered.filter(col => !col.hidden);
  const changeSelection = React.useCallback((id: string, checked: boolean) => {
    table.getRow(id)?.toggleSelected(checked);
  }, [table]);
  const pageIds = React.useMemo(() =>
    selectable ? shown.filter(row => canSelect?.(row.original.item) ?? true).map(row => row.id) : [], [shown, selectable, canSelect]);
  const selectedIds = React.useMemo(() => new Set(selected), [selected]);
  const selectPage = (checked: boolean) => {
    const page = new Set(pageIds);
    setSelected(checked ? [...new Set([...selected, ...page])] : selected.filter(id => !page.has(id)));
  };
  const { allChecked, someChecked } = React.useMemo(() => {
    const allChecked = pageIds.length > 0 && pageIds.every(id => selectedIds.has(id));
    return { allChecked, someChecked: !allChecked && pageIds.some(id => selectedIds.has(id)) };
  }, [pageIds, selectedIds]);
  return { expansion, table, shown, ordered, columns, byKey, sorting, multi, disclosure, expanded,
    changeSelection, pageIds, selectPage, allChecked, someChecked };
}
