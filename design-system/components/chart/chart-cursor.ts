import type { ChangeEvent } from "react";
import { useChartUpdate } from "./chart-update";

/** Place above any subtree that changes its sizing owner. Keys are distinct and ordered. */
export function useChartCursor(keys: readonly string[], options: {
  current?: string;
  defaultCurrent?: string;
  onChange?: (key: string) => void;
} = {}) {
  const [key, update] = useChartUpdate<string | undefined, string>(
    options.defaultCurrent ?? keys[0], options.current, options.onChange,
  );
  const index = key === undefined ? (keys.length ? 0 : -1) : keys.indexOf(key);
  const current = keys[index];
  function select(next: string) {
    if (keys.includes(next)) update(previous => previous === next ? undefined : next);
  }
  function move(delta: number) {
    if (!Number.isInteger(delta) || !delta || !keys.length) return;
    update(previous => {
      const from = previous === undefined ? 0 : keys.indexOf(previous);
      const i = from < 0 ? (delta < 0 ? keys.length - 1 : 0) : from + delta;
      const next = keys[Math.max(0, Math.min(keys.length - 1, i))];
      return previous === next ? undefined : next;
    });
  }
  // Omit a dormant cursor rather than point at a different row on a filtered plot.
  const input = index < 0 ? undefined : {
    type: "range" as const, min: 0, max: keys.length - 1, step: 1, value: index,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const next = keys[event.currentTarget.valueAsNumber];
      if (next !== undefined) select(next);
    },
  };
  return { current, index, select, move, input };
}
