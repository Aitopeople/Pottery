import * as React from "react";

type Preferences = { columnOrder: string[]; columnWidths: Record<string, number> };

function readPreferences(key: string): Preferences {
  const empty = { columnOrder: [], columnWidths: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!Array.isArray(raw?.columnOrder) || !raw.columnWidths || typeof raw.columnWidths !== "object") return empty;
    const columnOrder = Array.from(new Set<string>(raw.columnOrder.filter((v: unknown) => typeof v === "string")));
    const columnWidths = Object.fromEntries(Object.entries(raw.columnWidths)
      .filter((pair): pair is [string, number] => typeof pair[1] === "number" && Number.isFinite(pair[1]) && pair[1] > 0));
    return { columnOrder, columnWidths };
  } catch {
    return empty;
  }
}

/** Optional per-user storage. Only column keys and widths are persisted. */
export function useTablePreferences(key: string) {
  const empty = React.useMemo<Preferences>(() => ({ columnOrder: [], columnWidths: {} }), []);
  const [state, setState] = React.useState({ key, value: empty, dirty: false });
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate browser storage after SSR and when the account or schema changes
    setState({ key, value: readPreferences(key), dirty: false });
  }, [key]);
  const pendingWrite = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => pendingWrite.current?.(), [key]);
  React.useEffect(() => {
    if (!state.dirty) { pendingWrite.current = null; return; }
    // Coalesce pointer moves and flush before switching keys or unmounting.
    let pending = true;
    const flush = () => {
      if (!pending) return;
      pending = false;
      try {
        if (state.value === empty) localStorage.removeItem(state.key);
        else localStorage.setItem(state.key, JSON.stringify(state.value));
      } catch { /* Settings stay usable in memory when storage is unavailable. */ }
    };
    pendingWrite.current = flush;
    const timer = setTimeout(flush, 160);
    window.addEventListener("pagehide", flush);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", flush);
    };
  }, [state, empty]);
  const value = state.key === key ? state.value : empty;
  const update = (patch?: Partial<Preferences>) => setState(prev => ({
    key, dirty: true, value: patch ? { ...(prev.key === key ? prev.value : empty), ...patch } : empty,
  }));
  return {
    order: { value: value.columnOrder, onChange: (columnOrder: string[]) => update({ columnOrder }) },
    widths: { value: value.columnWidths, onChange: (columnWidths: Record<string, number>) => update({ columnWidths }) },
    reset: () => update(),
  };
}
