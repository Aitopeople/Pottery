import { updateExclusions, type Matching } from "./table-view";
import { rowSelectionFeature, type RowSelectionState, type Updater } from "@tanstack/react-table";

export function rowSelect() {
  return { rowSelectionFeature };
}

/** Controlled selection for one server page. Pass only eligible IDs, in the same scope as the query. */
export function matchingPage(ids: string[], scope: Omit<Matching, "exclusions">) {
  const current = scope.value;
  if (!current || current.queryKey !== scope.queryKey) return undefined;
  const excluded = new Set(current.excluded);
  const selected = ids.filter(id => !excluded.has(id));
  const rowSelection: RowSelectionState = Object.fromEntries(selected.map(id => [id, true]));
  return {
    rowSelection,
    onRowSelectionChange(update: Updater<RowSelectionState>) {
      const next = typeof update === "function" ? update(rowSelection) : update;
      const checked = ids.filter(id => Object.hasOwn(next, id) && next[id]);
      scope.onChange({ ...current, excluded: updateExclusions(current, selected, checked) });
    },
  };
}
