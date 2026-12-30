import { useState } from "react";

type Revision<T> = {
  identity: string | number;
  original: T;
  value: T;
  edited: boolean;
  pending?: symbol;
  partial?: T;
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
    change(s => ({ ...s, pending: ticket, partial: undefined, candidate: undefined, failed: false }));
    const update = (patch: Partial<Revision<T>>) => change(s =>
      s.pending === ticket ? { ...s, ...patch } : s);
    const finish = (patch: Partial<Revision<T>>) => update({ pending: undefined, partial: undefined, ...patch });
    return {
      /** The complete preview so far. Only resolve makes it eligible for review. */
      preview: (partial: T) => update({ partial }),
      resolve: (value: T) => finish({ candidate: { value } }),
      reject: () => finish({ failed: true }),
      cancel: () => finish({}),
    };
  }
  return {
    value: state.value, original: state.original, edited: state.edited,
    candidate: state.candidate, partial: state.partial, generating: !!state.pending, failed: !!state.failed,
    start,
    edit: (value: T) => change(s => ({ ...s, value, edited: true })),
    restore: () => change(s => ({ ...s, value: s.original, edited: false })),
    dismiss: () => change(s => s.candidate === state.candidate
      ? { ...s, candidate: undefined, failed: false } : s),
    accept: () => {
      const candidate = state.candidate;
      // A delayed confirmation covers both the candidate and the draft the user saw.
      if (candidate) change(s => s === state
        ? { identity, original: candidate.value, value: candidate.value, edited: false } : s);
    },
  };
}
