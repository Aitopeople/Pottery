/** Define the full set once. Filter or reorder the resulting series, not the palette. */
export const chartColors = ["var(--color-graphic-1)", "var(--color-graphic-2)", "var(--color-graphic-3)", "var(--color-graphic-4)", "var(--color-graphic-5)", "var(--color-graphic-6)"];

export interface ChartSeries<K extends string = string> {
  key: K;
  label: string;
  color: string;
  unit?: string;
  dash?: string;
  mark?: "line" | "bar" | "dot";
  /** Format the number only. Omit unit if the formatter supplies it. */
  /** Read nested fields or derive a value without altering source data. */
  read?: (row: object) => unknown;
  format?: (value: number) => string;
}

export function chartSeries<const K extends string>(
  definitions: readonly (Omit<ChartSeries<K>, "color"> & { color?: string })[],
  palette: readonly string[] = chartColors,
): ChartSeries<K>[] {
  const seen = new Set<string>();
  return definitions.map((series, i) => {
    if (seen.has(series.key)) throw new Error("Duplicate chart series key: " + series.key);
    seen.add(series.key);
    return { ...series, color: series.color ?? palette[i % palette.length] ?? "currentColor" };
  });
}

/** Keep tooltip, value list and table consistent even when a series has no mark. */
export function chartValue(series: ChartSeries, value: unknown, missing = "—") {
  const format = series.format ?? String;
  const valid = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
  let result: string;
  if (valid(value)) result = format(value);
  else if (Array.isArray(value) && value.length === 2 && value.every(valid) && value[0] <= value[1]) {
    result = format(value[0]) + "–" + format(value[1]);
  } else return missing;
  return series.unit ? result + " " + series.unit : result;
}
