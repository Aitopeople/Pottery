import { columnResizingFeature } from "@tanstack/react-table";
import { columnSizes } from "./table-columnSizing";

export function columnResize() {
  return { ...columnSizes(), columnResizingFeature };
}
