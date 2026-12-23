import { useFormat } from "@/components/ui/pottery-provider";
import { formatStatValue, Stat, StatGroup } from "@/components/ui/stat";
import type { ComparedTotal } from "./types";

export interface ComparisonKpisProps<S extends string> {
  /** The totals shown, in order. */
  totals: ComparedTotal<S>[];
  /** Each side's totals, as raw values. */
  a: Record<S, number>;
  b: Record<S, number>;
  names: { a: string; b: string };
  /** Names the strip for screen readers. */
  label: string;
}

/**
 * Optional: the totals behind the comparison, when the gap in totals is itself the answer. Each Stat is
 * side A, its change is the gap to side B, and its hint is B's own number, so both sides are readable
 * without the chart. Neither side is "good", so the change has no tone.
 */
export function ComparisonKpis<S extends string>({ totals, a, b, names, label }: ComparisonKpisProps<S>) {
  const f = useFormat();
  const labels = { noChange: f.text({ en: "Same", ko: "같음" }), vsPrevious: f.text({ en: `vs ${names.b}`, ko: `${names.b} 대비` }) };
  return (
    <div className="rounded-lg bg-surface-subtle p-md md:p-lg">
      <StatGroup label={label}>
        {totals.map((total, i) => {
          const valueB = total.value(b);
          return (
            <Stat
              key={i}
              label={total.label(names.a)}
              format={total.format}
              value={total.value(a)}
              previous={valueB}
              goodWhen="neutral"
              hint={valueB == null ? undefined : `${names.b}: ${formatStatValue(valueB, total.format, { locale: f.locale })}`}
              labels={labels}
            />
          );
        })}
      </StatGroup>
    </div>
  );
}
