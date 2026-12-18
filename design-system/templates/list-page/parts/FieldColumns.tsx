import type * as React from "react";
import { Badge } from "@/components/ui/badge";
import type { DataTableColumn } from "@/components/ui/data-table";
import { formatStatValue } from "@/components/ui/stat";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import { RowActions } from "./RowActions";
import type { ColumnSource, ListField } from "./types";

/** The actions column's key. */
export const ACTIONS = "actions";

/** Always show the identifier beside its checkbox and leave the actions directly accessible. */
export function cardKeys<T>({ fields }: ColumnSource<T>) {
  return [...fields.filter((field, index) => !index || !field.secondaryOnCard).map(field => field.key), ACTIONS];
}

/** The field's value as plain text: what the search box looks through. */
export function fieldText<T>(row: T, key: keyof T): string {
  const value = row[key];
  return value == null ? "" : String(value);
}

function writeCell<T>(field: ListField<T>, row: T, statuses: ColumnSource<T>["statuses"]): React.ReactNode {
  const value = row[field.key] as unknown;
  switch (field.kind) {
    case "id":
      return <span className="font-mono wrap-anywhere">{String(value)}</span>;
    case "date":
      return <span className="wrap-anywhere">{formatDate(value as Date)}</span>;
    case "datetime":
      return <span className="wrap-anywhere">{formatDateTime(value as Date)}</span>;
    case "money":
      return <span className="wrap-anywhere tabular-nums">{formatMoney(value as number)}</span>;
    case "number":
      return <span className="wrap-anywhere tabular-nums">{formatStatValue(value as number)}</span>;
    case "status": {
      const status = statuses?.find((s) => s.value === value);
      return <Badge tone={status?.tone}>{status?.label ?? String(value)}</Badge>;
    }
    default: {
      const second = field.secondary && fieldText(row, field.secondary);
      return second ? [value, second].join(" · ") : String(value ?? "");
    }
  }
}

/**
 * The content's fields as table columns, with the rules every column follows:
 * - The identifying column comes first, and the row's action button names it.
 * - Plain text stays readable through the cell disclosure. Cards show the full string.
 * - Money and counts are right-aligned and formatted with `@/lib/format`.
 * - A status is a Badge with words, never colour alone.
 * - The actions column is the last one, with a header only screen readers hear.
 * - A `sortable` field's header is a button; the rows arrive sorted, so the sort is the loader's job.
 *
 * It takes the fields, statuses, row actions and row id of any content that has them, a queue's too.
 */
export function fieldColumns<T>(content: ColumnSource<T>): DataTableColumn<T>[] {
  const columns: DataTableColumn<T>[] = content.fields.map((field) => ({
    key: field.key,
    minWidth: field.minWidth ?? ({ datetime: 204, date: 148, id: 168, money: 144, number: 112, status: 120, text: 132 })[field.kind],
    flex: field.flex,
    header: field.header,
    align: field.align ?? (field.kind === "money" || field.kind === "number" ? "right" : undefined),
    sortable: field.sortable,
    sortFirst: field.sortFirst,
    cell: field.cell ?? ((row: T) => writeCell(field, row, content.statuses)),
  }));
  const actions = content.rowActions;
  if (actions?.length) {
    columns.push({
      key: ACTIONS,
      width: 96,
      control: true,
      header: <span className="sr-only">{sample({ en: "Actions", ko: "작업" })}</span>,
      align: "center",
      cell: (row) => {
        const id = content.rowId(row);
        return (
          <RowActions
            label={sample({ en: `Actions for ${id}`, ko: `${id} 작업` })}
            actions={actions.map((a) => ({ label: a.label, danger: a.tone === "danger", onSelect: a.onSelect && (() => a.onSelect?.(row)) }))}
          />
        );
      },
    });
  }
  return columns;
}
