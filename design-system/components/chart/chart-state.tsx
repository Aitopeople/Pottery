import type { ReactNode } from "react";

/** The caller supplies localized content and any recovery action. */
export function ChartState({ state, children, loading, empty, error, height = 240 }: {
  state: "loading" | "empty" | "error" | "ready";
  children: ReactNode;
  loading: ReactNode;
  empty: ReactNode;
  error: ReactNode;
  height?: number;
}) {
  if (state === "ready") return children;
  return <div data-slot="chart-state" data-state={state} role={state === "error" ? "alert" : "status"}
    className="flex flex-col items-center justify-center gap-sm text-center text-body-sm wrap-anywhere" style={{ minHeight: height }}>
    {state === "loading" ? loading : state === "empty" ? empty : error}
  </div>;
}
