import * as React from "react";

/** Snapshot explicit IDs only. Remote matching selections stay with the caller. */
export function useBatchActions<Id extends string | number>(scope: string | number, ids: readonly Id[],
  onSelectionChange: (remaining: Id[]) => void) {
  const [pendingScope, setPendingScope] = React.useState<string | number>();
  if (pendingScope !== undefined && !Object.is(pendingScope, scope)) setPendingScope(undefined);
  // A confirmation belongs to one uninterrupted selection, even if the same IDs return.
  const [selection, setSelection] = React.useState(() => ({ scope, ids: [...ids] }));
  if (!Object.is(scope, selection.scope) || ids.length !== selection.ids.length ||
      ids.some((id, i) => !Object.is(id, selection.ids[i]))) {
    setSelection({ scope, ids: [...ids] });
  }
  const active = React.useRef<Set<Id> | null>(null);
  const latest = React.useRef<{ selection: typeof selection; onSelectionChange: typeof onSelectionChange } | null>(null);
  React.useLayoutEffect(() => () => {
    active.current = null;
    latest.current = null;
  }, [scope]);
  React.useLayoutEffect(() => {
    // Once deselected, a row no longer belongs to the pending operation.
    if (active.current && latest.current?.selection !== selection) {
      const current = new Set(selection.ids);
      for (const id of active.current) if (!current.has(id)) active.current.delete(id);
    }
    latest.current = { selection, onSelectionChange };
  }, [selection, onSelectionChange]);

  async function run(execute: (snapshot: readonly Id[]) => Promise<readonly Id[]>) {
    if (active.current || latest.current?.selection !== selection || !selection.ids.length) return;
    const selected = active.current = new Set(selection.ids);
    setPendingScope(scope);
    try {
      const failed = new Set(await execute([...selected]));
      if (selected !== active.current) return;
      const { selection: current, onSelectionChange: update } = latest.current;
      update(current.ids.filter(id => !selected.has(id) || failed.has(id)));
    } finally {
      if (selected === active.current) {
        active.current = null;
        setPendingScope(undefined);
      }
    }
  }
  function clear() {
    if (!active.current && latest.current?.selection === selection) latest.current.onSelectionChange([]);
  }
  return { count: ids.length, pending: pendingScope !== undefined, run, clear };
}
