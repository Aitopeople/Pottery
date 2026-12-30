import { globalFilteringFeature } from "@tanstack/react-table";
import { columnFilters } from "./table-filtering";

export function globalSearch() {
  return { ...columnFilters(), globalFilteringFeature };
}
