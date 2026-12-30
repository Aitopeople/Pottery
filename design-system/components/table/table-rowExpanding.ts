import { rowExpandingFeature, createExpandedRowModel } from "@tanstack/react-table";

export function rowExpand() {
  return { rowExpandingFeature, expandedRowModel: createExpandedRowModel() };
}
