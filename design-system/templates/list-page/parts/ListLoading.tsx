import type * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface ListLoadingProps {
  /** The table's name, the same as RecordTable's. */
  label: string;
  /**
   * The real column headers, so the columns stand where they will stay when the rows arrive. `control` marks
   * a column of buttons (RowActions): its block is a control's size, so the rows are as tall as the real ones.
   */
  columns: { key: string; header: React.ReactNode; align?: "left" | "right"; control?: boolean }[];
  /** What a screen reader hears while the rows load: "Loading …" with the records' name. */
  status: string;
  /** As many as one page shows, so the pagination does not jump. */
  rows?: number;
  selectable?: boolean;
}

/**
 * The table's shape while its rows load: the real headers over rows of Skeleton, so nothing moves when the
 * data arrives. The table is marked busy and the status is announced once; the blocks themselves are hidden
 * from screen readers.
 */
export function ListLoading({ label, columns, status, rows = 8, selectable }: ListLoadingProps) {
  return (
    <>
      <span role="status" className="sr-only">
        {status}
      </span>
      <Table aria-label={label} aria-busy="true">
        <TableHeader>
          <TableRow>
            {selectable && (
              <TableHead>
                <Skeleton className="size-(--spacing-md)" />
              </TableHead>
            )}
            {columns.map((col) => (
              <TableHead key={col.key} align={col.align === "right" ? "right" : undefined}>
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }, (_, i) => (
            <TableRow key={i}>
              {selectable && (
                <TableCell>
                  <Skeleton className="size-(--spacing-md)" />
                </TableCell>
              )}
              {columns.map((col) => (
                <TableCell key={col.key} align={col.align === "right" ? "right" : undefined}>
                  {col.control ? <Skeleton className="ms-auto size-(--spacing-control-sm)" /> : <Skeleton className="h-(--spacing-sm) w-full" />}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
