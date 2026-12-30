import type { ReactNode } from "react";

export interface SparkPlot {
  points: ({ x: number; y: number } | null)[];
  values: SparklineProps["values"];
  y: (value: number) => number;
  low: number;
  high: number;
}

export interface SparklineProps {
  values: readonly (number | null | undefined)[];
  "aria-label": string;
  /** Use the same range across rows to compare their magnitudes. */
  domain?: readonly [number, number];
  width?: number;
  height?: number;
  className?: string;
  color?: string;
  draw?: (plot: SparkPlot) => ReactNode;
  overlay?: (plot: SparkPlot) => ReactNode;
}

function MiniPlot({ values, domain, width = 102, height = 32, className, color, draw, overlay, bars, "aria-label": label }: SparklineProps & { bars: boolean }) {
  const valid = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  let low = domain?.[0] ?? valid[0] ?? 0;
  let high = domain?.[1] ?? low;
  if (!domain) for (const v of valid) {
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  if (bars) {
    low = Math.min(low, 0);
    high = Math.max(high, 0);
  }
  const y = (v: number) => low === high ? 16 : 30 - 28 * Math.max(0, Math.min(1, (v - low) / (high - low)));
  const step = 98 / Math.max(1, values.length - (bars ? 0 : 1));
  const points = values.map((v, i) => v == null || !Number.isFinite(v) ? null : {
    x: values.length === 1 ? 51 : 2 + (bars ? i + 0.5 : i) * step, y: y(v),
  });
  const plot = { points, y, values, low, high };
  return <svg color={color} data-slot={bars ? "mini-bar" : "sparkline"} role="img" aria-label={label}
    width={width} height={height} viewBox="0 0 102 32" className={className} fill="currentColor">
    {draw ? draw(plot) : bars ? points.map((p, i) => p && <rect key={i} x={p.x - step * 0.36} y={Math.min(p.y, y(0))}
      width={step * 0.72} height={Math.abs(p.y - y(0))} />) : <>
      <path d={points.map((p, i) => p ? (points[i-1] ? "L" : "M") + p.x + " " + p.y : "").join(" ")}
        stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none" />
      {points.map((p, i) => p && !points[i+1] && <circle key={i} cx={p.x} cy={p.y} r="2" />)}
    </>}
    {overlay?.(plot)}
  </svg>;
}

export function Sparkline(props: SparklineProps) {
  return <MiniPlot {...props} bars={false} />;
}

export function MiniBar(props: SparklineProps) {
  return <MiniPlot {...props} bars />;
}
