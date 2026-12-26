import type { ExportColumn } from "@/components/ui/export-dialog";
import type { ListEntity, ListField, ListRowAction, ListSort, ListStatus } from "../../shared/parts/list/types";

/*
 * The shape of a queue page's content (content.ts). Generic over the row, so a project's own requests
 * type-check against the same shape. A queue is a list whose rows wait in stages and are moved on, so it
 * shares list-page's entity, fields, row actions and sort; what it adds is the stages, the moves between
 * them, and the search panel's dates and numbers.
 */

/** A stage a row waits in: a tab with its count, and a value of the row's `status` field. */
export interface QueueStage extends ListStatus {
  /** The tab says nothing waits here (with no search): what this means, and that it is fine. */
  empty: { title: string; description: string };
}

/** Moving the selected rows from their stage to another. */
export interface QueueMove {
  id: string;
  /** The stages (tab values) it moves rows from: its button shows on those tabs only. */
  from: string[];
  /** The stage the rows go to. */
  to: string;
  /** The button, saying what it does to how many: "Approve 3 requests". */
  label: (count: number) => string;
  /** Asks why first (rejecting, cancelling): the dialog's title and the reason field's label and hint. */
  reason?: { title: (count: number) => string; label: string; placeholder?: string };
  /** `danger`: it ends the request; its button is the danger style. */
  tone?: "danger";
}

/** What a move answers: the rows the server moved, and the ones it could not, each with why. */
export interface MoveResult {
  moved: string[];
  failed: { id: string; reason: string }[];
}

/** A date the search panel's period counts on ("Requested", "Ordered"), and the row's field that holds it. */
export interface QueueDateBasis<T> {
  value: string;
  label: string;
  key: keyof T & string;
}

export interface QueueContent<T> {
  /** What one row is, counted in both languages: "12 requests", "요청 12건". */
  entity: ListEntity;
  text: {
    /** The page's h1: what waits here. */
    title: string;
    /** No rows at all yet: what will arrive here, and from where. */
    firstUse: { title: string; description: string; action?: string };
    /** The keyword field in the search panel: its label and what it looks through. */
    keyword: { label: string; placeholder: string };
    /** The numbers field in the search panel: which numbers people paste in. */
    ids: { label: string; placeholder: string };
    /** The period field's label in the search panel. */
    period: string;
    /** What the import adds or changes in bulk: the dialog's title and one line under it. */
    import: { title: string; description: string };
    /** Why people export, as an example under the reason field (when the export asks for one). */
    exportReason?: string;
  };
  /** The columns, in the order people scan a row: what it is, when it came in, what, who, why, its stage. */
  fields: ListField<T>[];
  /** The row's identifier as people read it: it names the row's checkbox and its actions menu. */
  rowId: (row: T) => string;
  /** The fields the numbers box matches exactly (case aside): the request's own number, an order number. */
  idKeys: (keyof T & string)[];
  /** The order a stage opens in. A queue is worked from the front: oldest first. */
  defaultSort?: ListSort<T>;
  /** The stages, in the order a row moves through them. Each is a tab; the `status` field holds one of them. */
  statuses: QueueStage[];
  /** The tab the page opens on: the stage where work waits. */
  defaultStatus: string;
  /** How rows move on, stage to stage, many at a time. */
  moves: QueueMove[];
  /** The dates the period can count on, the first by default. */
  dateBases: QueueDateBasis<T>[];
  rowActions?: ListRowAction<T>[];
  /** The columns an export can include; mark personal data with `personal`. */
  exportColumns: ExportColumn[];
  /** Personal data leaves in a file: ask why, and set the file's password (a Korean back-office rule). */
  exportSensitive?: { reason?: boolean; password?: boolean };
  rows: T[];
}
