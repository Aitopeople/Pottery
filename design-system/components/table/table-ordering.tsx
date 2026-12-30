import { GripVertical } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import { columnOrderingFeature } from "@tanstack/table-core";
import type { Control, GripProps, Ordering } from "./table-types";

function Grip({ label, message, moving, start, cancel, choose, move }: GripProps) {
  return (
    <button type="button" aria-label={label} aria-pressed={moving} title={label}
      className="cn-move" draggable
      onDragStart={e => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", label);
        start(true);
      }}
      onDragEnd={cancel}
      onClick={choose}
      onKeyDown={e => {
        if (e.key === "Escape") { cancel(); return; }
        const direction = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
        const step = e.key === "ArrowLeft" ? -direction : e.key === "ArrowRight" ? direction
          : e.key === "Home" ? -Infinity : e.key === "End" ? Infinity : 0;
        if (!step) return;
        e.preventDefault();
        move(step, e.currentTarget);
      }}>
      <PotteryIcon name="grip" glyph={GripVertical} />
      {moving && <span className="sr-only" role="status">{message}</span>}
    </button>
  );
}

const features = { columnOrderingFeature };
export function ordering({ enabled, ...state }: Control<string[]> & { enabled?: boolean } = {}): Ordering {
  return { state, enabled, features, Grip };
}
