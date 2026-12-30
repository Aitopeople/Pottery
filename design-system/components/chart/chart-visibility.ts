import { useChartUpdate } from "./chart-update";
import { useState } from "react";

/** Highlight is transient. Visibility changes only on activation. */
export function useChartVisibility(keys: readonly string[], options: {
  mode?: "toggle" | "isolate";
  hiddenKeys?: readonly string[];
  defaultHiddenKeys?: readonly string[];
  onChange?: (hidden: string[]) => void;
} = {}) {
  const [hidden, update] = useChartUpdate<readonly string[], string[]>(
    options.defaultHiddenKeys ?? [], options.hiddenKeys, options.onChange,
  );
  const [focus, highlight] = useState<string | null>(null);
  const hiddenKeys = keys.filter(k => hidden.includes(k));
  const visible = keys.filter(k => !hiddenKeys.includes(k));
  function activate(key: string) {
    if (!keys.includes(key)) return;
    update(previous => {
      if (options.mode === "isolate") {
        const rest = keys.filter(k => k !== key);
        return !previous.includes(key) && rest.every(k => previous.includes(k)) ? [] : rest;
      }
      return previous.includes(key) ? previous.filter(k => k !== key) : [...previous, key];
    });
  }
  return { hiddenKeys, visible, highlighted: focus !== null && visible.includes(focus) ? focus : null,
    highlight, activate, reset: () => update(() => []) };
}
