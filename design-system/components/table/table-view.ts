import type * as React from "react";

export type TableSortDirection = "asc" | "desc";

const defaultLabels = {
  edit: (label: string, id: string) => `Edit ${label} for ${id}`,
  save: "Save", cancel: "Cancel", failed: "Could not save. Try again.",
  move: (label: string) => `Move ${label}`,
  moving: (label: string) => `Moving ${label}. Choose another position or press Escape.`,
  priority: (rank: number, desc: boolean) => `Sort priority ${rank}, ${desc ? "descending" : "ascending"}`,
  level: (depth: number) => `Level ${depth}`,
  details: (id: string) => `Details for ${id}`,
  resize: (label: string) => `Resize ${label}`,
  selectAll: "Select all rows",
  selectPage: "Select rows on this page",
  selectRow: (id: string) => `Select ${id}`,
  /** Read by screen readers while `loading` shows skeleton rows. */
  loading: "Loading rows",
  /** Shown in place of the rows when there are none, unless `empty` is passed. */
  empty: "No data",
};
const koreanLabels: typeof defaultLabels = {
  edit: (label, id) => `${id} ${label} 수정`,
  save: "저장", cancel: "취소", failed: "저장하지 못했습니다. 다시 시도해 주세요.",
  move: label => `${label} 열 이동`,
  moving: label => `${label} 열 이동 중. 옮길 위치를 선택하거나 Escape 키로 취소하세요.`,
  priority: (rank, desc) => `${rank}순위 ${desc ? "내림차순" : "오름차순"}`,
  level: depth => `${depth}단계`,
  details: (id) => `${id} 추가 정보`,
  resize: (label) => `${label} 너비 조절`,
  selectAll: "전체 선택",
  selectPage: "현재 페이지 선택",
  selectRow: (id) => `${id} 선택`,
  loading: "행을 불러오는 중",
  empty: "데이터가 없어요",
};
export const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface TableColumn<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  /** Opt into a text draft. Custom input types and actions can also live in cell. */
  edit?: {
    canEdit?: (row: T) => boolean;
    /** Restore a draft when this editable cell first mounts. */
    defaultDraft?: (row: T) => string | undefined;
    inputMode?: React.ComponentProps<"input">["inputMode"];
    value: (row: T) => string;
    validate?: (value: string, row: T) => string | undefined;
    save: (row: T, value: string) => void | Promise<void>;
    /** Explicit Escape or Cancel only. Hiding a row keeps its draft. */
    onCancel?: (row: T) => void;
  };
  align?: "start" | "end" | "left" | "center" | "right";
  /** For a dedicated control track. Budget the full target width, including zoom. */
  control?: boolean;
  /** CSS pixels. An explicit width takes precedence over flex. */
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  flex?: number;
  overflowMode?: "wrap" | "nowrap" | "truncate" | "fade";
  sticky?: "start" | "end";
  hidden?: boolean;
  resizable?: boolean;
  /** Accessible column name when header is a custom element. */
  label?: string;
  className?: string;
  /** The header becomes a button that sorts by this column, and says how the table is sorted (`aria-sort`). */
  sortable?: boolean;
  /** The direction the first press sorts in. Newest first reads better for dates and amounts: `"desc"`. Default `"asc"`. */
  sortFirst?: TableSortDirection;
  /** Client mode only: the value rows are compared by. Defaults to `row[key]`. */
  sortValue?: (row: T) => string | number | Date | null | undefined;
}

export type Labels = typeof defaultLabels;
export type Control<V> = { onChange?: (next: V) => void } & (
  | { value: V; defaultValue?: never }
  | { value?: never; defaultValue?: V }
);

export type Draft = { value: string; saving?: boolean; error?: string } | null;
export interface DraftEntry {
  read: () => Draft;
  subscribe: (notify: () => void) => () => void;
  update: (next: Draft) => void;
}
export interface EditProps<T> {
  drafts: Map<string, DraftEntry>;
  row: T; id: string; col: TableColumn<T>; edit: NonNullable<TableColumn<T>["edit"]>; labels: Labels;
  trackDraft?: (id: string, open: boolean) => void;
}
export interface WindowProps {
  active: boolean;
  shown: readonly { id: string }[];
  merges?: readonly Int32Array[];
  panels?: readonly string[];
  container: React.RefObject<HTMLTableElement | null>;
  headerHeight: number;
  retained: number[];
  children: (window: RowWindow) => React.ReactNode;
}
export interface RowWindow {
  count: number;
  items: { start: number; end: number; index: number; recordIndex: number; panelIndex?: number }[];
  measureElement: (node: HTMLTableRowElement | null) => void;
  total: number;
}
export interface Presentation<T> {
  details?: { render: (row: T) => React.ReactNode; layout?: "row" | "viewport" };
  expansion?: { state: Control<string[]>; canExpand?: (row: T) => boolean };
  editing?: { Editor: <R>(props: EditProps<R>) => React.ReactNode };
  virtualRows?: {
    Window: React.ComponentType<WindowProps>;
    segment: (runs: Int32Array) => Int32Array;
  };
  feedback?: { loading?: boolean; loadingRows?: number; empty?: React.ReactNode; Skeleton: React.ComponentType<{ className: string }> };
  labels?: Partial<Labels>;
  highlightOnHover?: boolean;
  classNames?: Partial<Record<"head" | "sort" | "row" | "cell" | "expand" | "detail", string>>;
}

/** The server interprets this query and rechecks eligibility at execution. */
export interface TableMatchingSelection {
  queryKey: string;
  excluded: string[];
}
export interface Matching {
  queryKey: string;
  value?: TableMatchingSelection;
  onChange: (selection: TableMatchingSelection) => void;
  exclusions: (current: TableMatchingSelection, prior: string[], next: string[]) => string[];
}

export function updateExclusions(current: TableMatchingSelection, prior: string[], ids: string[]) {
  const next = new Set(ids);
  const excluded = new Set(current.excluded);
  for (const id of prior) if (!next.has(id)) excluded.add(id);
  for (const id of next) excluded.delete(id);
  return [...excluded];
}
