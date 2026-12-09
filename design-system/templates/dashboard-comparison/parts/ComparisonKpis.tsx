import { Stat, StatGroup } from "@/components/ui/stat";
import { formatLocale, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";

/** One side's totals, as raw values. */
export interface SideTotals {
  revenue: number;
  orders: number;
}

export interface ComparisonKpisProps {
  a: SideTotals;
  b: SideTotals;
  names: { a: string; b: string };
  /** Names the strip for screen readers. */
  label: string;
}

/** A plain count in the reader's language. @/lib/format has no plain-number helper yet; Stat writes numbers the same way. */
const count = (value: number) => new Intl.NumberFormat(formatLocale() === "ko" ? "ko-KR" : "en-US").format(value);

/**
 * Optional: the totals behind the comparison, when the gap in totals is itself the answer. Each Stat is
 * side A, its change is the gap to side B, and its hint is B's own number, so both sides are readable
 * without the chart. Neither side is "good", so the change has no tone.
 */
export function ComparisonKpis({ a, b, names, label }: ComparisonKpisProps) {
  const labels = { noChange: sample({ en: "Same", ko: "같음" }), vsPrevious: sample({ en: `vs ${names.b}`, ko: `${names.b} 대비` }) };
  const average = (t: SideTotals) => (t.orders ? Math.round(t.revenue / t.orders) : null);
  const averageB = average(b);
  return (
    <StatGroup label={label}>
      <Stat
        label={sample({ en: `Revenue, ${names.a}`, ko: `${names.a} 매출` })}
        format="currency"
        value={a.revenue}
        previous={b.revenue}
        goodWhen="neutral"
        hint={`${names.b}: ${formatMoney(b.revenue)}`}
        labels={labels}
      />
      <Stat
        label={sample({ en: `Orders, ${names.a}`, ko: `${names.a} 주문 수` })}
        format="number"
        value={a.orders}
        previous={b.orders}
        goodWhen="neutral"
        hint={`${names.b}: ${count(b.orders)}`}
        labels={labels}
      />
      <Stat
        label={sample({ en: `Average order, ${names.a}`, ko: `${names.a} 평균 주문 금액` })}
        format="currency"
        value={average(a)}
        previous={averageB}
        goodWhen="neutral"
        hint={averageB == null ? undefined : `${names.b}: ${formatMoney(averageB)}`}
        labels={labels}
      />
    </StatGroup>
  );
}
