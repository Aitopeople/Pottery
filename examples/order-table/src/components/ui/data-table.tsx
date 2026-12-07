import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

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
  "aria-label"?: string;
  className?: string;
}

export function DataTable<T>({ columns, rows, getRowId, selectable, empty = "데이터가 없습니다", className, ...props }: DataTableProps<T>) {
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
            <TableHead className="w-[2.75rem] pr-0">
              <Checkbox
                aria-label="전체 선택"
                checked={allChecked}
                indeterminate={someChecked}
                onCheckedChange={(checked) => setSelected(checked ? ids : [])}
              />
            </TableHead>
          )}
          {columns.map((col) => (
            <TableHead key={col.key} className={cn(col.align === "right" && "text-right tabular-nums", col.className)}>
              {col.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell colSpan={columns.length + (selectable ? 1 : 0)} className="h-[8rem] text-center text-fg-subtle">
              {empty}
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row) => {
            const id = getRowId(row);
            const isSelected = selected.includes(id);
            return (
              <TableRow key={id} selected={isSelected}>
                {selectable && (
                  <TableCell className="w-[2.75rem] pr-0">
                    <Checkbox
                      aria-label={`${id} 선택`}
                      checked={isSelected}
                      onCheckedChange={(checked) => setSelected(checked ? [...selected, id] : selected.filter((s) => s !== id))}
                    />
                  </TableCell>
                )}
                {columns.map((col) => (
                  <TableCell key={col.key} className={cn(col.align === "right" && "text-right tabular-nums", col.className)}>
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
