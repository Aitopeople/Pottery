"use client";

import { useState, type ReactNode, type MouseEvent } from "react";
import type { SparkPlot } from "./sparkline";

export interface SparkCursorProps {
  values: SparkPlot["values"];
  "aria-label": string;
  format: (index: number, value: number) => string;
  selected?: number;
  onSelect?: (index: number) => void;
  bars?: boolean;
  children: (index: number | undefined) => ReactNode;
}

export function SparkCursor({ values, format, selected, onSelect, bars, children, "aria-label": label }: SparkCursorProps) {
  const [cursor, setCursor] = useState<number>();
  const valid = values.flatMap((v, i) => v != null && Number.isFinite(v) ? [i] : []);
  if (!valid.length) return <>{children(undefined)}</>;
  const inspecting = cursor != null && valid.includes(cursor);
  const current = inspecting ? cursor : selected != null && valid.includes(selected) ? selected : valid[0];
  const position = valid.indexOf(current);
  const title = format(current, values[current]!);
  const nearest = (event: MouseEvent<HTMLSpanElement>) => {
    // Account for the SVG's centered viewBox when width and height have a different ratio.
    const { left, width, height } = event.currentTarget.getBoundingClientRect();
    const scale = Math.min(width / 102, height / 32);
    const fraction = 0.5 + (event.clientX - left - width / 2) / (98 * scale);
    const index = bars ? fraction * values.length - 0.5 : fraction * (values.length - 1);
    return valid.reduce((a, b) => Math.abs(b - index) < Math.abs(a - index) ? b : a);
  };
  return <span data-slot="spark-cursor" role="slider" tabIndex={0} aria-label={label}
    aria-valuemin={1} aria-valuemax={valid.length} aria-valuenow={position + 1} aria-valuetext={title}
    className="relative inline-flex max-w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    onPointerMove={e => setCursor(nearest(e))}
    onPointerLeave={e => { if (e.currentTarget !== document.activeElement) setCursor(undefined); }}
    onFocus={() => setCursor(current)} onBlur={() => setCursor(undefined)}
    onClick={event => {
      const next = event.detail ? nearest(event) : current;
      setCursor(next);
      onSelect?.(next);
    }}
    onKeyDown={event => {
      const key = event.key;
      if (key === "ArrowRight" || key === "ArrowUp") setCursor(valid[Math.min(valid.length - 1, position + 1)]);
      else if (key === "ArrowLeft" || key === "ArrowDown") setCursor(valid[Math.max(0, position - 1)]);
      else if (key === "Home") setCursor(valid[0]);
      else if (key === "End") setCursor(valid[valid.length - 1]);
      else if (key === "Escape") setCursor(undefined);
      else if (key === "Enter" || key === " ") onSelect?.(current);
      else return;
      event.preventDefault();
    }}>
    {children(inspecting || current === selected ? current : undefined)}
    {inspecting && <span aria-hidden className="pointer-events-none absolute bottom-full start-0 z-10 max-w-full rounded-sm bg-surface-floating px-xs text-label-sm text-fg shadow-hint wrap-anywhere">
      {title}
    </span>}
  </span>;
}
