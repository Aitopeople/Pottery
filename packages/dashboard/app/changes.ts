import { useEffect, useSyncExternalStore } from "react";
import { api, CHANGED_EVENT } from "./api.ts";

export type Changes = Awaited<ReturnType<typeof api.changes>>;
type Snapshot = { data?: Changes; error?: string };

/**
 * The change list, shared by everything that shows it (the rail badge and the changes screen). Each
 * moment the list can have changed costs one /api/changes request: callers that ask while a request
 * for the current state is out share it, a write (CHANGED_EVENT) starts a fresh one that every caller
 * receives, and an answer to a request older than the latest write is dropped.
 */
let snapshot: Snapshot = {};
/** Bumped by each write: a request started before it cannot describe the files after it. */
let generation = 0;
let pending: { generation: number; promise: Promise<void> } | undefined;
/** When the list for the current generation landed. */
let landed: { generation: number; at: number } | undefined;
const listeners = new Set<() => void>();

/** A screen mounting right after another fetched the list (the badge, then the changes screen) reuses it. */
const MOUNT_REUSE_MS = 2000;

const publish = (next: Snapshot) => {
  snapshot = next;
  for (const l of listeners) l();
};

/**
 * Fetch the list unless a request for the current state is already out; resolves when it lands.
 * `maxAge`: also reuse a list for the current state that landed at most this many ms ago.
 */
export function refreshChanges({ maxAge = 0 }: { maxAge?: number } = {}): Promise<void> {
  if (pending && pending.generation === generation) return pending.promise;
  if (maxAge && landed?.generation === generation && Date.now() - landed.at <= maxAge) return Promise.resolve();
  const asked = generation;
  const promise = api.changes().then(
    (data) => {
      if (asked !== generation) return;
      landed = { generation: asked, at: Date.now() };
      publish({ data });
    },
    (e: Error) => {
      if (asked === generation) publish({ ...snapshot, error: e.message });
    },
  );
  const entry = { generation: asked, promise };
  pending = entry;
  void promise.finally(() => {
    if (pending === entry) pending = undefined;
  });
  return promise;
}

/** The files may have changed: whatever is out now answers for the old state. */
function invalidate() {
  generation++;
  void refreshChanges();
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener(CHANGED_EVENT, invalidate);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener(CHANGED_EVENT, invalidate);
  };
}

/** Tests start from nothing. */
export function resetChanges() {
  snapshot = {};
  generation++;
  pending = undefined;
  landed = undefined;
}

/**
 * The change list, fetched when a caller mounts (unless another caller just fetched or is fetching it)
 * and again after every write. `refetchOnFocus`: editor saves happen outside the dashboard, so coming
 * back to the window looks again.
 */
export function useChanges({ refetchOnFocus = false }: { refetchOnFocus?: boolean } = {}): Snapshot {
  const current = useSyncExternalStore(subscribe, () => snapshot);
  useEffect(() => {
    void refreshChanges({ maxAge: MOUNT_REUSE_MS });
    if (!refetchOnFocus) return;
    window.addEventListener("focus", invalidate);
    return () => window.removeEventListener("focus", invalidate);
  }, [refetchOnFocus]);
  return current;
}
