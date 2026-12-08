import { startTransition, useActionState, useRef } from "react";

/**
 * Runs a write (Apply, 되돌리기, 교체) as a React action and reports whether one is in flight.
 *
 * `pending` comes from useActionState, so no screen keeps its own busy flag or `finally`. A second
 * click that lands before the disabled button re-renders is dropped rather than queued: useActionState
 * would otherwise run it after the first and send the same write twice. A thrown error goes to
 * `onError`; the job clears old errors itself when it starts.
 */
export function useAction(onError: (message: string) => void) {
  const running = useRef(false);
  const [, dispatch, pending] = useActionState(async (_: null, job: () => Promise<void>) => {
    try {
      await job();
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      running.current = false;
    }
    return null;
  }, null);
  const run = (job: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    startTransition(() => dispatch(job));
  };
  return [run, pending] as const;
}
