import type * as React from "react";
import type * as TS from "@tanstack/table-core";
import type { TableMarkupProps } from "./table-parts";

import type { Control, Matching, TableColumn, Presentation, TableSortDirection } from "./table-view";
export * from "./table-view";

/** The column a table is sorted by. The same shape as `TableSort` in `@/lib/table-query`. */
export interface TableSort {
  key: string;
  direction: TableSortDirection;
}

/** A custom layout receives the same ordered rows and actions as the default renderer. */
export interface TableView<T> {
  columns: TableColumn<T>[];
  sorts: TableSort[];
  toggleSort: (key: string) => void;
  rows: Array<{
    id: string;
    row: T;
    depth: number;
    selected: boolean;
    canSelect: boolean;
    toggleSelected: () => void;
    expanded: boolean;
    canExpand: boolean;
    toggleExpanded: () => void;
  }>;
  allSelected: boolean;
  someSelected: boolean;
  selectPage: (checked: boolean) => void;
}

export interface Sorting extends SortingOptions {
  features: { rowSortingFeature: typeof TS.rowSortingFeature; sortedRowModel: ReturnType<typeof TS.createSortedRowModel> };
  Icon: React.ComponentType<{ direction: TableSortDirection | null }>;
}
export type SortState = Control<TableSort[]>;
export interface SortingOptions { state: SortState; multiple?: boolean; mode?: "client" | "server"; enabled?: boolean }
export interface Selection<T> {
  state: Control<string[]>;
  canSelect?: (row: T) => boolean;
  disabled?: boolean;
  matching?: Matching;
  features: { rowSelectionFeature: typeof TS.rowSelectionFeature };
  Checkbox: React.ComponentType<{ checked: boolean; indeterminate?: boolean; disabled?: boolean; "aria-label": string; onCheckedChange: (checked: boolean) => void }>;
  Cell: React.ComponentType<{ id: string; label: string; checked: boolean; disabled?: boolean; change: (id: string, checked: boolean) => void }>;
}
export interface Expansion<T> {
  Disclosure: React.ComponentType<{ tree?: boolean; visible: boolean; label: string; controls?: string; className?: string; onClick: () => void }>;
  state: Control<string[]>;
  canExpand?: (row: T) => boolean;
  features: { rowExpandingFeature: typeof TS.rowExpandingFeature; expandedRowModel: ReturnType<typeof TS.createExpandedRowModel> };
}
export interface Ordering {
  state: Control<string[]>;
  features: { columnOrderingFeature: typeof TS.columnOrderingFeature };
  enabled?: boolean;
  Grip: React.ComponentType<GripProps>;
}
export interface GripProps {
  label: string; moving: boolean; message: string;
  start: (drag: boolean) => void; cancel: () => void;
  choose: () => void;
  move: (delta: number, element: HTMLButtonElement) => void;
}
export interface Sizing {
  state: Control<Record<string, number>>;
  Handle: React.ComponentType<{ track: { size: number; min: number; max: number }; label: string; change: (width?: number) => void }>;
}
export interface ModelOptions<T> extends Presentation<T> {
  rows: T[];
  columns: TableColumn<T>[];
  getRowId: (row: T) => string;
  sorting?: Sorting;
  selection?: Selection<T>;
  expansion?: Expansion<T>;
  tree?: { getSubRows: (row: T) => T[] | undefined; expansion: Expansion<T> };
  details?: { render: (row: T) => React.ReactNode; layout?: "row" | "viewport"; expansion: Expansion<T> };
  ordering?: Ordering;
  sizing?: Sizing;
}
export type RecordProps<T> = ModelOptions<T> & {
  root: Omit<TableMarkupProps, "children">;
  children?: (view: TableView<T>) => React.ReactNode;
};
