/** One owner per field. Cancel on unmount. Late responses cannot replace a newer query. */
export function latestOptions<T>(load: (query: string, signal: AbortSignal) => Promise<T>, receive: (result: T) => void, fail: (error: unknown) => void) {
  let current: AbortController | undefined;
  return {
    cancel() { current?.abort(); },
    async search(query: string) {
      current?.abort();
      const request = current = new AbortController();
      let result: T;
      try { result = await load(query, request.signal); }
      catch (error) { if (!request.signal.aborted) fail(error); return; }
      if (!request.signal.aborted) receive(result);
    },
  };
}
