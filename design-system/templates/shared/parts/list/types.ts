import type * as React from "react";

/*
 * The shape of a list page's content (content.ts). Generic over the row, so a project's own records
 * type-check against the same shape. The parts and the page read these values; only content.ts knows the
 * example domain.
 */

/**
 * What one row is, in both languages, as `formatCount` takes it: the English singular and plural, the Korean
 * noun and its counter (건, 명, 개). The page also writes its plain sentences from it ("Loading …",
 * "…을 불러오고 있어요", "Search …"), so they need no copy of their own.
 */
export interface ListEntity {
  en: { one: string; other: string };
  ko: { noun: string; counter: string };
}

/**
 * How a field's value is written in its cell. The kind carries the column rules: an `id` is monospaced and
 * never wraps; `text` wraps, Korean keeping its words whole; `money` and `number` are right-aligned and
 * formatted through `@/lib/format`; dates can reflow at large text sizes; `status` is a Badge with words.
 * `datetime` and `date` are moments, shown in the PotteryProvider's time zone; `day` is a calendar date (a due
 * date, a birthday), which no time zone moves.
 */
export type ListFieldKind = "id" | "text" | "day" | "date" | "datetime" | "money" | "number" | "status";

export interface ListField<T> {
  /** Optional table geometry. Cards still use natural text flow. */
  minWidth?: number;
  flex?: number;
  compare?: boolean;
  /** The row's property this column shows. */
  key: keyof T & string;
  header: string;
  kind: ListFieldKind;
  /** Keep this field in the row's disclosure on narrow screens. */
  secondaryOnCard?: boolean;
  /** Secondary text, joined to the primary value when present. */
  secondary?: keyof T & string;
  /** The search box looks through this field (and its secondary line). */
  searchable?: boolean;
  /** Overrides the kind's alignment. */
  align?: "left" | "right";
  /** The header sorts by this field: the server (or `sampleQuery`) orders the rows, the table only asks. */
  sortable?: boolean;
  /** The direction the first press sorts in: `desc` for dates and amounts, so the newest or largest come first. */
  sortFirst?: "asc" | "desc";
  /** Your own cell, when no kind fits. Written in a .tsx file of your own, as content.ts has no JSX. */
  cell?: (row: T) => React.ReactNode;
}

/** A value of the `status` field: its words and its tone, never colour alone. */
export interface ListStatus {
  value: string;
  label: string;
  tone: "neutral" | "success" | "info" | "warning" | "danger";
}

/** What can be done to one row, in the row's actions menu. */
export interface ListRowAction<T> {
  id: string;
  label: string;
  /** `danger`: destructive, shown last after a separator. */
  tone?: "danger";
  onSelect?: (row: T) => void;
}

/** What can be done to every selected row at once. Its label says how many rows it acts on. */
export interface ListBulkAction {
  id: string;
  label: (count: number) => string;
  onSelect?: (ids: string[]) => void;
}

/** The column a list is sorted by: a field's key and a direction. */
export interface ListSort<T> {
  key: keyof T & string;
  direction: "asc" | "desc";
}

/** One page of rows, as a loader answers a query: the rows on this page, and how many match in all. */
export interface ListResult<T> {
  rows: T[];
  total: number;
}

/** What FieldColumns needs to write the columns: the parts of a list's or a queue's content about one row. */
export type ColumnSource<T> = Pick<ListContent<T>, "fields" | "statuses" | "rowActions" | "rowId">;

export interface ListContent<T> {
  entity: ListEntity;
  text: {
    /** The page's h1: what the records are. */
    title: string;
    /** The header's one primary action, such as creating a record. */
    create?: string;
    /** What the search box looks through, in the words people use. */
    searchPlaceholder: string;
    /** Nothing has been made yet: what the list will hold, and the first thing to do. */
    firstUse: { title: string; description: string; action?: string };
  };
  /** The columns, in the sequence people scan a row: what it is, when, who, its state, how much. */
  fields: ListField<T>[];
  /** The row's identifier as people read it: it names the row's checkbox and its actions menu. */
  rowId: (row: T) => string;
  /** The order the list opens in, on a `sortable` field. Without it, the order the loader gives. */
  defaultSort?: ListSort<T>;
  /** The values of the `status` field. With them, the toolbar filters by status. */
  statuses?: ListStatus[];
  rowActions?: ListRowAction<T>[];
  /** With these, rows can be selected. */
  bulkActions?: ListBulkAction[];
  rows: T[];
}
