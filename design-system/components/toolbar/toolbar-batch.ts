import * as React from "react";

/** Snapshot explicit IDs only. Remote matching selections stay with the caller. */
export function useBatchActions<Id extends string | number>(scope: string | number, ids: readonly Id[],
  onSelectionChange: (remaining: Id[]) => void) {
  const [pending, setPending] = React.useState(false);
  const active = React.useRef<symbol | null>(null);
  const latest = React.useRef({ids, onSelectionChange});
  React.useLayoutEffect(() => { latest.current = {ids, onSelectionChange}; });
  React.useLayoutEffect(() => {
    setPending(false);
    return () => { active.current = null; };
  }, [scope]);

  async function run(execute: (snapshot: readonly Id[]) => Promise<readonly Id[]>) {
    if (active.current || !ids.length) return;
    const ticket = active.current = Symbol();
    const selected = new Set(ids);
    setPending(true);
    try {
      const failed = new Set(await execute([...selected]));
      if (ticket !== active.current) return;
      const {ids: current, onSelectionChange: update} = latest.current;
      update(current.filter(id => !selected.has(id) || failed.has(id)));
    } finally {
      if (ticket === active.current) {
        active.current = null;
        setPending(false);
      }
    }
  }
  return { count: ids.length, pending, run, clear: () => { if (!active.current) onSelectionChange([]); } };
}
