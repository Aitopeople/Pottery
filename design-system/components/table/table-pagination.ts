import { rowPaginationFeature, createPaginatedRowModel } from "@tanstack/react-table";

export function rowPages() {
  return { rowPaginationFeature, paginatedRowModel: createPaginatedRowModel() };
}
