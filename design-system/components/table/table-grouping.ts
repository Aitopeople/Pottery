import { columnGroupingFeature, createGroupedRowModel } from "@tanstack/react-table";

export function groups() {
  return { columnGroupingFeature, groupedRowModel: createGroupedRowModel() };
}
