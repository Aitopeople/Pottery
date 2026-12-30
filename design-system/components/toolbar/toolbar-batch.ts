import * as React from "react";

/** Snapshot explicit IDs only. Remote matching selections stay with the caller. */
export function useBatchActions<Id extends string | number>(scope: string | number, ids: readonly Id[],
  onSelectionChange: (remaining: Id[]) => void) {
  const [pendingScope, setPendingScope] = React.useState<string | number>();
  if (pendingScope !== undefined && !Object.is(pendingScope, scope)) setPendingScope(undefined);
  const active = React.useRef<symbol | null>(null);
  const latest = React.useRef({ids, onSelectionChange});
  React.useLayoutEffect(() => { latest.current = {ids, onSelectionChange}; });
  React.useLayoutEffect(() => () => { active.current = null; }, [scope]);

  async function run(execute: (snapshot: readonly Id[]) => Promise<readonly Id[]>) {
    if (active.current || !ids.length) return;
    const ticket = active.current = Symbol();
    const selected = new Set(ids);
    setPendingScope(scope);
    try {
      const failed = new Set(await execute([...selected]));
      if (ticket !== active.current) return;
      const {ids: current, onSelectionChange: update} = latest.current;
      update(current.filter(id => !selected.has(id) || failed.has(id)));
    } finally {
      if (ticket === active.current) {
        active.current = null;
        setPendingScope(undefined);
      }
    }
  }
  return { count: ids.length, pending: pendingScope !== undefined, run, clear: () => { if (!active.current) onSelectionChange([]); } };
}
