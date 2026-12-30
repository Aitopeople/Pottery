import { createSortedRowModel, rowSortingFeature } from "@tanstack/table-core";
import { SortIcon } from "./table-icons";
import type { Sorting, SortingOptions, SortState, TableSort, TableSortDirection } from "./table-types";

/** The sort after one press on a column's header: first direction, the other one, then none. */
export function nextSort(current: TableSort | null, key: string, first: TableSortDirection = "asc"): TableSort | null {
  if (!current || current.key !== key) return { key, direction: first };
  if (current.direction === first) return { key, direction: first === "asc" ? "desc" : "asc" };
  return null;
}

const features = { rowSortingFeature, sortedRowModel: createSortedRowModel() };
export function sorting({ multiple, mode, enabled, ...state }: SortState & Omit<SortingOptions, "state"> = {}): Sorting {
  return { state, multiple, mode, enabled, features, Icon: SortIcon };
}
