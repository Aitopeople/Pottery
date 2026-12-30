import { useState } from "react";

type Revision<T> = {
  identity: string | number;
  original: T;
  value: T;
  edited: boolean;
  pending?: symbol;
  candidate?: { value: T };
  failed?: boolean;
};

/** Keep generation separate from the accepted value. Use immutable values and a record/version key. */
export function useAIRevision<T>(identity: string | number, initial: T) {
  const fresh = (): Revision<T> => ({ identity, original: initial, value: initial, edited: false });
  const [stored, set] = useState(fresh);
  const state = Object.is(stored.identity, identity) ? stored : fresh();
  if (state !== stored) set(state);
  const change = (fn: (s: Revision<T>) => Revision<T>) =>
    set(s => Object.is(s.identity, identity) ? fn(s) : s);
  function start() {
    const ticket = Symbol();
    change(s => ({ ...s, pending: ticket, candidate: undefined, failed: false }));
    const finish = (patch: Partial<Revision<T>>) => change(s =>
      s.pending === ticket ? { ...s, pending: undefined, ...patch } : s);
    return {
      resolve: (value: T) => finish({ candidate: { value } }),
      reject: () => finish({ failed: true }),
      cancel: () => finish({}),
    };
  }
  return {
    value: state.value, original: state.original, edited: state.edited,
    candidate: state.candidate, generating: !!state.pending, failed: !!state.failed,
    start,
    edit: (value: T) => change(s => ({ ...s, value, edited: true })),
    restore: () => change(s => ({ ...s, value: s.original, edited: false })),
    dismiss: () => change(s => ({ ...s, candidate: undefined, failed: false })),
    accept: () => {
      const candidate = state.candidate;
      if (candidate) change(s => s.candidate === candidate
        ? { identity, original: candidate.value, value: candidate.value, edited: false } : s);
    },
  };
}
