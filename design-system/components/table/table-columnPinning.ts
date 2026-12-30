import { columnPinningFeature } from "@tanstack/react-table";
import { columnSizes } from "./table-columnSizing";

export function pinnedColumns() {
  return { ...columnSizes(), columnPinningFeature };
}
