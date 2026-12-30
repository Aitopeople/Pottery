import { rowAggregationFeature, aggregationFn_sum, aggregationFn_extent } from "@tanstack/react-table";

export function aggregates() {
  return { rowAggregationFeature, aggregationFns: { sum: aggregationFn_sum, extent: aggregationFn_extent } };
}
