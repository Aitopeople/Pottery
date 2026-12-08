/** Runs `callback` later and returns a function that cancels it. */
export type Schedule = (callback: () => void) => () => void;

/**
 * The next animation frame: a pointer drag sends at most one value per frame. A hidden page gets no
 * frames, so a timer stands in after 100 ms and a value typed there is still sent.
 */
export const nextFrame: Schedule = (callback) => {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    callback();
  };
  const frame = requestAnimationFrame(run);
  const timer = setTimeout(run, 100);
  return () => {
    done = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
};

export interface LatestRequest<T> {
  /** The newest value to send. Values pushed while a request is out replace each other. */
  push(value: T): void;
  /** Drop the value waiting to be sent and abort the request that is out; its answer is ignored. */
  cancel(): void;
}

/**
 * Sends the newest of a fast stream of values (a colour drag) to the server: at most one request out at
 * a time and at most one per frame. While a request is out, newer values replace each other, and the
 * last one is sent as soon as the answer arrives, so the final value always goes out, even when the
 * pointer stops between frames. Every answer that arrives is delivered (the preview follows the drag
 * at the server's pace); a cancelled request is aborted and its answer dropped.
 */
export function latestRequest<T, R>({
  run,
  onResult,
  onError,
  schedule = nextFrame,
}: {
  run: (value: T, signal: AbortSignal) => Promise<R>;
  onResult: (result: R) => void;
  onError: (error: Error) => void;
  schedule?: Schedule;
}): LatestRequest<T> {
  let waiting: { value: T } | undefined;
  let out: AbortController | undefined;
  let unschedule: (() => void) | undefined;

  const send = () => {
    unschedule = undefined;
    if (!waiting || out) return;
    const { value } = waiting;
    waiting = undefined;
    const controller = new AbortController();
    out = controller;
    let request: Promise<R>;
    try {
      request = run(value, controller.signal);
    } catch (error) {
      request = Promise.reject(error);
    }
    request
      .then(
        (result) => {
          if (!controller.signal.aborted) onResult(result);
        },
        (error: unknown) => {
          if (!controller.signal.aborted) onError(error instanceof Error ? error : new Error(String(error)));
        },
      )
      .finally(() => {
        if (out !== controller) return;
        out = undefined;
        if (waiting) unschedule = schedule(send);
      });
  };

  return {
    push(value) {
      waiting = { value };
      if (!out && !unschedule) unschedule = schedule(send);
    },
    cancel() {
      waiting = undefined;
      unschedule?.();
      unschedule = undefined;
      out?.abort();
      out = undefined;
    },
  };
}
