import { useChartUpdate } from "./chart-update";

export type ChartRange = readonly [string, string];

/** Inclusive window over ordered, distinct row keys. Share the range by key across views. */
export function useChartRange(keys: readonly string[], options: {
  range?: ChartRange | null;
  defaultRange?: ChartRange | null;
  onChange?: (range: ChartRange | null) => void;
} = {}) {
  const [requested, update] = useChartUpdate<ChartRange | null>(
    options.defaultRange ?? null, options.range, options.onChange,
  );
  function bounds(range: ChartRange | null) {
    const a = range ? keys.indexOf(range[0]) : -1;
    const b = range ? keys.indexOf(range[1]) : -1;
    const valid = a >= 0 && b >= 0;
    const start = valid ? Math.min(a, b) : 0;
    const end = valid ? Math.max(a, b) + 1 : keys.length;
    return { start, end, count: end - start, valid };
  }
  const { start, end, count, valid } = bounds(requested);
  function setRange(next: ChartRange | null) {
    if (!next || bounds(next).valid) update(() => next);
  }
  function move(from: number, size: number): ChartRange | null | undefined {
    if (!keys.length) return;
    if (size >= keys.length) return null;
    const i = Math.max(0, Math.min(keys.length - size, Math.round(from)));
    return [keys[i], keys[i + size - 1]];
  }
  function zoom(factor: number, centerKey?: string) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    update(previous => {
      const { start, count } = bounds(previous);
      const size = Math.max(1, Math.round(count / factor));
      const pivot = centerKey === undefined ? -1 : keys.indexOf(centerKey);
      return move((pivot < 0 ? start + (count - 1) / 2 : pivot) - (size - 1) / 2, size);
    });
  }
  function pan(steps: number) {
    if (!Number.isFinite(steps)) return;
    update(previous => {
      const { start, count } = bounds(previous);
      return move(start + steps, count);
    });
  }
  // Brush uses inclusive ends. Keep the full data on its chart, slice only linked consumers.
  function fromBrush({ startIndex, endIndex }: { startIndex?: number; endIndex?: number }) {
    update(previous => {
      const { start, end } = bounds(previous);
      const first = startIndex ?? start;
      const last = endIndex ?? end - 1;
      if (!Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last >= keys.length || last < first) return;
      if (first === start && last === end - 1) return;
      return first === 0 && last === keys.length - 1 ? null : [keys[first], keys[last]];
    });
  }
  return {
    brush: count ? { startIndex: start, endIndex: end - 1, onChange: fromBrush } : undefined,
    start, end, keys: keys.slice(start, end), range: valid ? [keys[start], keys[end - 1]] as const : null,
    setRange, reset: () => setRange(null), zoom, pan,
  };
}
