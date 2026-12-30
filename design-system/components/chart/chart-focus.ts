import { useState } from "react";

export interface ChartTarget {
  key: string;
  series?: string;
  axis?: string;
  kind?: "point" | "axis" | "series" | "node" | "link";
}

/** Share a target by identity. A pinned detail survives hover, filtering and reordering. */
export function useChartFocus(options: {
  highlighted?: ChartTarget | null;
  pinned?: ChartTarget | null;
  onHighlight?: (target: ChartTarget | null) => void;
  onPin?: (target: ChartTarget | null) => void;
} = {}) {
  const [hover, setHover] = useState<ChartTarget | null>(null);
  const [fixed, setFixed] = useState<ChartTarget | null>(null);
  const highlighted = options.highlighted === undefined ? hover : options.highlighted;
  const pinned = options.pinned === undefined ? fixed : options.pinned;
  function highlight(next: ChartTarget | null) {
    if (options.highlighted === undefined) setHover(next);
    options.onHighlight?.(next);
  }
  function pin(next: ChartTarget | null) {
    if (options.pinned === undefined) setFixed(next);
    options.onPin?.(next);
  }
  return { highlighted, pinned, active: pinned ?? highlighted, highlight, pin };
}
