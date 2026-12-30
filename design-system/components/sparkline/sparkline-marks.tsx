import type { SparkPlot } from "./sparkline";

export function sparkTrend(values: SparkPlot["values"], colors: { up: string; down: string; flat: string }) {
  let first: number | undefined, last = 0;
  for (const v of values) if (v != null && Number.isFinite(v)) {
    first ??= v;
    last = v;
  }
  return first == null || first === last ? colors.flat : last > first ? colors.up : colors.down;
}

export function sparkMarks({ reference, extrema, active }: {
  reference?: number;
  extrema?: boolean;
  active?: number;
}) {
  return ({ points, values, y, low, high }: SparkPlot) => {
    let min = -1, max = -1;
    if (extrema) points.forEach((p, i) => {
      if (!p) return;
      if (min < 0 || values[i]! < values[min]!) min = i;
      if (max < 0 || values[i]! > values[max]!) max = i;
    });
    const point = active == null ? null : points[active];
    return <>
      {reference != null && reference >= low && reference <= high &&
        <path d={"M2 " + y(reference) + "H100"} stroke="currentColor" strokeDasharray="3 2" />}
      {[...new Set([min, max])].map(i => {
        const p = points[i];
        return p && <circle key={i} cx={p.x} cy={p.y} r="2" />;
      })}
      {point && <g stroke="currentColor">
        <path d={"M" + point.x + " 0V32"} />
        <circle cx={point.x} cy={point.y} r="2" fill="var(--color-surface)" />
      </g>}
    </>;
  };
}
