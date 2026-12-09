import { Select, type SelectOption } from "@/components/ui/select";

export interface ComparisonFilterValues {
  period: string;
  /** The first side, drawn first and in the first chart color. */
  a: string;
  /** The side it is compared with. */
  b: string;
}

export interface ComparisonFiltersProps {
  value: ComparisonFilterValues;
  onChange: (value: ComparisonFilterValues) => void;
  periods: SelectOption[];
  /** What can be compared: segments (channels, plans, regions) or periods. */
  sides: SelectOption[];
  labels: { period: string; a: string; b: string };
}

/**
 * What is compared, in PageShell's filters row: the period first, then the two sides. A side cannot be
 * compared with itself, so each select disables the other's choice.
 */
export function ComparisonFilters({ value, onChange, periods, sides, labels }: ComparisonFiltersProps) {
  const without = (taken: string) => sides.map((s) => ({ ...s, disabled: s.value === taken }));
  return (
    <>
      <Select aria-label={labels.period} options={periods} value={value.period} onValueChange={(period) => period && onChange({ ...value, period })} />
      <Select aria-label={labels.a} options={without(value.b)} value={value.a} onValueChange={(a) => a && onChange({ ...value, a })} />
      <Select aria-label={labels.b} options={without(value.a)} value={value.b} onValueChange={(b) => b && onChange({ ...value, b })} />
    </>
  );
}
