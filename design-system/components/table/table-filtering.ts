import {
  columnFilteringFeature, createFilteredRowModel, filterFn_includesString, filterFn_equals,
  filterFn_inNumberRange, filterFn_inDateRange, filterFn_weakEquals, filterFn_arrIncludes,
} from "@tanstack/react-table";

export function columnFilters() {
  return {
    columnFilteringFeature, filteredRowModel: createFilteredRowModel(),
    filterFns: {
      includesString: filterFn_includesString, equals: filterFn_equals, weakEquals: filterFn_weakEquals,
      inNumberRange: filterFn_inNumberRange, inDateRange: filterFn_inDateRange, arrIncludes: filterFn_arrIncludes,
    },
  };
}
