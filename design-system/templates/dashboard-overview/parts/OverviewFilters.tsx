import { Select, type SelectOption } from "@/components/ui/select";
import type { DashboardFilters } from "./types";

export interface OverviewFiltersProps {
  value: DashboardFilters;
  onChange: (value: DashboardFilters) => void;
  periods: SelectOption[];
  /** The one segment filter (a channel, a region, a plan). Leave out when the page has none. */
  segments?: SelectOption[];
  /** Names for the selects, in the product's language. */
  labels: { period: string; segment?: string };
}

/**
 * The filters that change every section of the page, in PageShell's filters row. The period comes first:
 * it is what every number on the page is read against. A filter that would change only one card belongs
 * in that card; a filter that changes nothing on the page is left out.
 */
export function OverviewFilters({ value, onChange, periods, segments, labels }: OverviewFiltersProps) {
  return (
    <>
      <Select aria-label={labels.period} options={periods} value={value.period} onValueChange={(period) => period && onChange({ ...value, period })} />
      {segments && (
        <Select aria-label={labels.segment} options={segments} value={value.segment} onValueChange={(segment) => segment && onChange({ ...value, segment })} />
      )}
    </>
  );
}
