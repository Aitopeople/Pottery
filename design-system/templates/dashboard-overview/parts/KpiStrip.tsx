import { Stat, StatGroup } from "@/components/ui/stat";
import { sample } from "@/lib/sample";

/** One headline measure: this period's raw value and, when there is one, the period before's. */
export interface Measure {
  value: number | null;
  /** Leave out, or null, when there is nothing to compare with: no change is shown then. */
  previous?: number | null;
}

/** The answer to "how are we doing": the few numbers someone checks first. Six at most. */
export interface Kpis {
  revenue: Measure;
  orders: Measure;
  averageOrder: Measure;
  conversion: Measure;
  refundRate: Measure;
}

export interface KpiStripProps {
  kpis: Kpis;
  /** Names the strip for screen readers: what period the numbers cover. */
  label: string;
  /** What the change is measured against, in words: "vs the same days in November". */
  compareLabel: string;
}

/**
 * The page's answer, first: one Stat per measure, each with its change from the period before. A number
 * shown here is not repeated by a section below; the sections explain it or break it down.
 */
export function KpiStrip({ kpis, label, compareLabel }: KpiStripProps) {
  const labels = { noChange: sample({ en: "No change", ko: "변화 없음" }), vsPrevious: compareLabel };
  return (
    <StatGroup label={label}>
      <Stat label={sample({ en: "Revenue", ko: "매출" })} format="currency" {...kpis.revenue} labels={labels} />
      <Stat label={sample({ en: "Orders", ko: "주문 수" })} format="number" {...kpis.orders} labels={labels} />
      <Stat label={sample({ en: "Average order", ko: "평균 주문 금액" })} format="currency" {...kpis.averageOrder} labels={labels} />
      <Stat
        label={sample({ en: "Conversion rate", ko: "구매 전환율" })}
        format="percent"
        {...kpis.conversion}
        hint={sample({ en: "Of visits that ended in an order", ko: "방문 중 주문까지 간 비율" })}
        labels={labels}
      />
      <Stat
        label={sample({ en: "Refund rate", ko: "환불률" })}
        format="percent"
        goodWhen="down"
        {...kpis.refundRate}
        hint={sample({ en: "Of paid orders", ko: "결제한 주문 중" })}
        labels={labels}
      />
    </StatGroup>
  );
}
