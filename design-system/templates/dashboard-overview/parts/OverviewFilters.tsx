import { Select, type SelectOption } from "@/components/ui/select";

export interface OverviewFilterValues {
  period: string;
  channel: string;
}

export interface OverviewFiltersProps {
  value: OverviewFilterValues;
  onChange: (value: OverviewFilterValues) => void;
  periods: SelectOption[];
  channels: SelectOption[];
  /** Names for the two selects, in the product's language. */
  labels: { period: string; channel: string };
}

/**
 * The filters that change every section of the page, in PageShell's filters row. The period comes first:
 * it is what every number on the page is read against. A filter that would change only one card belongs
 * in that card; a filter that changes nothing on the page is left out.
 */
export function OverviewFilters({ value, onChange, periods, channels, labels }: OverviewFiltersProps) {
  return (
    <>
      <Select aria-label={labels.period} options={periods} value={value.period} onValueChange={(period) => period && onChange({ ...value, period })} />
      <Select aria-label={labels.channel} options={channels} value={value.channel} onValueChange={(channel) => channel && onChange({ ...value, channel })} />
    </>
  );
}
