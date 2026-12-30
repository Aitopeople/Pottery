import * as React from "react";
import type { Control, Sizing } from "./table-types";

function ResizeHandle({ track, label, change }: {
  track: { size: number; min: number; max: number };
  label: string;
  change: (width?: number) => void;
}) {
  const handle = React.useRef<HTMLSpanElement>(null);
  const drag = React.useRef<{ x: number; width: number } | null>(null);
  const direction = (el: HTMLElement) => getComputedStyle(el).direction === "rtl" ? -1 : 1;
  const { size, min, max } = track;
  React.useLayoutEffect(() => {
    if (!drag.current && handle.current === document.activeElement) {
      handle.current?.scrollIntoView?.({ inline: "nearest", block: "nearest" });
    }
  }, [size]);
  const resize = (next: number) => change(Math.max(min, Math.min(max, Math.round(next))));
  return (
    <span ref={handle} role="separator" tabIndex={0} className="cn-resize" aria-orientation="vertical"
      aria-label={label} aria-valuenow={Math.round(size)} aria-valuemin={min} aria-valuemax={max}
      onDoubleClick={() => change()}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, width: size };
      }}
      onPointerMove={e => {
        if (drag.current && e.currentTarget.hasPointerCapture(e.pointerId)) {
          resize(drag.current.width + (e.clientX - drag.current.x) * direction(e.currentTarget));
        }
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={e => {
        const step = direction(e.currentTarget) * (e.shiftKey ? 32 : 8);
        if (e.key === "ArrowLeft") resize(size - step);
        else if (e.key === "ArrowRight") resize(size + step);
        else if (e.key === "Home") resize(min);
        else if (e.key === "End") resize(max);
        else if (e.key === "Enter") change();
        else return;
        e.preventDefault();
      }}
    />
  );
}

export function sizing(state: Control<Record<string, number>> = {}): Sizing {
  return { state, Handle: ResizeHandle };
}
