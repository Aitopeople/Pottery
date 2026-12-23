import { useFormat } from "@/components/ui/pottery-provider";
import { Stat, StatGroup } from "@/components/ui/stat";
import type { DetailFigure } from "./types";

export interface KeyFiguresProps<T> {
  /** Names the strip for screen readers: "Purchases and points". */
  label: string;
  /** Up to six, the one people check first leading. */
  items: DetailFigure<T>[];
  record: T;
}

/**
 * The record's few numbers that matter, as Stats above its fields. A number shown here is not repeated in a
 * section below. No comparison with a period before: this is one record, not a trend.
 */
export function KeyFigures<T>({ label, items, record }: KeyFiguresProps<T>) {
  const f = useFormat();
  const labels = f.text({ en: { missing: "No data" }, ko: { missing: "값 없음" } });
  return (
    <div className="rounded-lg bg-surface-subtle p-md md:p-lg">
      <StatGroup label={label}>
        {items.map((figure) => {
          const value = record[figure.key];
          return <Stat key={figure.key} label={figure.label} value={typeof value === "number" && Number.isFinite(value) ? value : null} format={figure.format} hint={figure.hint} labels={labels} />;
        })}
      </StatGroup>
    </div>
  );
}
