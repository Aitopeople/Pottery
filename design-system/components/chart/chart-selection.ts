import { useState } from "react";

/** Pass the resolved key to any number of plots, tables or detail views. */
export function useChartSelection(keys: readonly string[], options: {
  selected?: string | null;
  defaultSelected?: string | null;
  onChange?: (key: string | null) => void;
} = {}) {
  const [local, setLocal] = useState(options.defaultSelected ?? null);
  const key = options.selected === undefined ? local : options.selected;
  function select(next: string | null) {
    if (next !== null && !keys.includes(next)) return;
    if (options.selected === undefined) setLocal(next);
    options.onChange?.(next);
  }
  return { selected: key !== null && keys.includes(key) ? key : null, select };
}
