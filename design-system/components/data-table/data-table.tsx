import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const defaultLabels = {
  selectAll: "Select all rows",
  selectRow: (id: string) => `Select ${id}`,
};

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  align?: "left" | "right";
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  selectable?: boolean;
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  empty?: React.ReactNode;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  "aria-label"?: string;
  className?: string;
}

export function DataTable<T>({ columns, rows, getRowId, selectable, empty = "No data", labels, className, ...props }: DataTableProps<T>) {
  const l = { ...defaultLabels, ...labels };
  const [innerSelected, setInnerSelected] = React.useState<string[]>([]);
  const selected = props.selected ?? innerSelected;
  const setSelected = (ids: string[]) => {
    setInnerSelected(ids);
    props.onSelectedChange?.(ids);
  };
  const ids = rows.map(getRowId);
  const allChecked = ids.length > 0 && ids.every((id) => selected.includes(id));
  const someChecked = !allChecked && ids.some((id) => selected.includes(id));

  return (
    <Table aria-label={props["aria-label"]} className={className}>
      <TableHeader>
        <TableRow>
          {selectable && (
            <TableHead className="cn-select-cell">
              <Checkbox
                aria-label={l.selectAll}
                checked={allChecked}
                indeterminate={someChecked}
                onCheckedChange={(checked) => setSelected(checked ? ids : [])}
              />
            </TableHead>
          )}
          {columns.map((col) => (
            <TableHead key={col.key} align={col.align === "right" ? "right" : undefined} className={cn(col.align === "right" && "cn-numeric", col.className)}>
              {col.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell colSpan={columns.length + (selectable ? 1 : 0)} align="center" className="cn-empty">
              <span className="cn-empty-text">{empty}</span>
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row) => {
            const id = getRowId(row);
            const isSelected = selected.includes(id);
            return (
              <TableRow key={id} selected={isSelected}>
                {selectable && (
                  <TableCell className="cn-select-cell">
                    <Checkbox
                      aria-label={l.selectRow(id)}
                      checked={isSelected}
                      onCheckedChange={(checked) => setSelected(checked ? [...selected, id] : selected.filter((s) => s !== id))}
                    />
                  </TableCell>
                )}
                {columns.map((col) => (
                  <TableCell key={col.key} align={col.align === "right" ? "right" : undefined} className={cn(col.align === "right" && "cn-numeric", col.className)}>
                    {col.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
