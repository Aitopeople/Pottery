/** Structural public controller inputs keep this observer independent of the rendering engine. */
interface Clock {
  setTimeout(callback: (now: number) => void, delay?: number): () => void;
}
interface Handle {
  getAnimationId(): string;
  getState(): string;
  getProgress(): number;
  tick(now: number): number;
  getInterpolated(): number | string;
  complete(): void;
}
export interface ChartMotionEvent {
  run: number;
  id: string;
  phase: "scheduled" | "finished" | "cancelled" | "failed";
}

/** Supply a stable instance to AnimationControllerProvider. Observe actual runs, not data commits. */
export function createChartMotion(notify: (event: ChartMotionEvent) => void) {
  let serial = 0;
  return (clock: Clock, handle: Handle, paint: (value: number | string) => void) => {
    const run = ++serial;
    const id = handle.getAnimationId();
    let closed = false;
    let stop: (() => void) | undefined;
    function settle(phase: "cancelled" | "failed" | "finished") {
      if (closed) return;
      closed = true;
      stop?.();
      if (phase === "finished" && handle.getState() !== "completed") {
        try {
          handle.complete();
        } catch (error) {
          notify({ run, id, phase: "failed" });
          throw error;
        }
      }
      notify({ run, id, phase });
    }
    function frame(now: number) {
      if (closed) return;
      stop = undefined;
      try {
        const delay = handle.tick(now);
        if (handle.getState() === "completed") return settle("finished");
        if (handle.getState() === "active") {
          paint(handle.getInterpolated());
          if (closed) return;
          if (handle.getProgress() >= 1) return settle("finished");
        }
        stop = clock.setTimeout(frame, delay);
      } catch (error) {
        settle("failed");
        throw error;
      }
    }
    notify({ run, id, phase: "scheduled" });
    try {
      stop = clock.setTimeout(frame, 0);
    } catch (error) {
      settle("failed");
      throw error;
    }
    return () => settle("cancelled");
  };
}
