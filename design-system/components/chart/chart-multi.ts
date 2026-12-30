import { useChartUpdate } from "./chart-update";

/** Dormant keys survive filtering. Replace or clear explicitly to forget them. */
export function useChartMultiSelection(keys: readonly string[], options: {
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onChange?: (keys: string[]) => void;
} = {}) {
  const [current, update] = useChartUpdate<readonly string[], string[]>(
    options.defaultSelected ?? [], options.selected, options.onChange,
  );
  const selected = new Set(current);
  const valid = new Set(keys);
  function toggle(key: string) {
    if (!valid.has(key)) return;
    update(previous => {
      const next = new Set(previous);
      if (!next.delete(key)) next.add(key);
      return Array.from(next);
    });
  }
  return {
    selected: keys.filter(key => selected.has(key)), toggle,
    replace: (next: readonly string[]) => update(() => Array.from(new Set(next.filter(k => valid.has(k))))),
    clear: () => update(() => []),
  };
}
