import type * as React from "react";
import { Badge } from "@/components/ui/badge";
import type { DataTableColumn } from "@/components/ui/data-table";
import { VStack } from "@/components/ui/stack";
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
      return <span className="font-mono whitespace-nowrap">{String(value)}</span>;
    case "date":
      return <span className="whitespace-nowrap">{formatDate(value as Date)}</span>;
    case "datetime":
      return <span className="whitespace-nowrap">{formatDateTime(value as Date)}</span>;
    case "money":
      return <span className="whitespace-nowrap tabular-nums">{formatMoney(value as number)}</span>;
    case "number":
      return <span className="whitespace-nowrap tabular-nums">{formatStatValue(value as number)}</span>;
    case "status": {
      const status = statuses?.find((s) => s.value === value);
      return <Badge tone={status?.tone}>{status?.label ?? String(value)}</Badge>;
    }
    default: {
      if (!field.secondary) return <span className="break-keep wrap-break-word">{String(value ?? "")}</span>;
      const second = fieldText(row, field.secondary);
      return (
        <VStack gap="3xs">
          <span className="break-keep wrap-break-word">{String(value ?? "")}</span>
          {second && <span className="break-keep wrap-break-word text-fg-subtle">{second}</span>}
        </VStack>
      );
    }
  }
}

/**
 * The content's fields as table columns, with the rules every column follows:
 * - The identifying column comes first, and the row's action button names it.
 * - Text that can be long wraps, Korean keeping its words whole, instead of being cut off: a `title`
 *   tooltip cannot be read by keyboard, touch or screen reader. A word longer than the column widens the
 *   table, which then scrolls sideways in its own container.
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
      header: <span className="sr-only">{sample({ en: "Actions", ko: "작업" })}</span>,
      align: "right",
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
