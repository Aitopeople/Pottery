import { useLayoutEffect, useRef, useState } from "react";

/** Compose synchronous actions before React commits. Keep notifications outside state updaters. */
export function useChartUpdate<T, Next extends T = T>(
  initial: T, controlled: T | undefined, notify?: (next: Next) => void,
) {
  const [local, setLocal] = useState(initial);
  const value = controlled === undefined ? local : controlled;
  const pending = useRef({ value });
  useLayoutEffect(() => { pending.current = { value }; });
  function update(action: (current: T) => Next | undefined) {
    const next = action(pending.current.value);
    if (next === undefined) return;
    const request = { value: next };
    pending.current = request;
    if (controlled === undefined) setLocal(() => next);
    else {
      // A controlled owner may decline a change without rendering again.
      queueMicrotask(() => { if (pending.current === request) pending.current = { value }; });
    }
    notify?.(next);
  }
  return [value, update] as const;
}
