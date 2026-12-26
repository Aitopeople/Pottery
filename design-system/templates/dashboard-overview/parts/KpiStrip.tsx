import { useFormat } from "@/components/ui/pottery-provider";
import { Stat, StatGroup } from "@/components/ui/stat";
import type { KpiDefinition, Measure } from "./types";

export interface KpiStripProps<K extends string> {
  /** The measures, in the order they are shown. Six at most. */
  definitions: KpiDefinition<K>[];
  /** This period's values, by measure. */
  kpis: Record<K, Measure>;
  /** Names the strip for screen readers: what period the numbers cover. */
  label: string;
  /** What the change is measured against, in words: "vs the same days in November". */
  compareLabel: string;
}

/**
 * The page's answer, first: one Stat per measure, each with its change from the period before. A number
 * shown here is not repeated by a section below; the sections explain it or break it down.
 */
export function KpiStrip<K extends string>({ definitions, kpis, label, compareLabel }: KpiStripProps<K>) {
  const f = useFormat();
  const labels = { noChange: f.text({ en: "No change", ko: "변화 없음" }), vsPrevious: compareLabel };
  return (
    <div className="rounded-lg bg-surface-subtle p-md md:p-lg">
      <StatGroup label={label}>
        {definitions.map((kpi) => (
          <Stat key={kpi.key} label={kpi.label} format={kpi.format} goodWhen={kpi.goodWhen} {...kpis[kpi.key]} hint={kpi.hint} labels={labels} />
        ))}
      </StatGroup>
    </div>
  );
}
