import * as React from "react";
import { Toggle } from "@/components/ui/toggle";
import { formatLocale } from "@/lib/format";
import { cn } from "@/lib/utils";

/*
 * The one pause control for anything that moves on its own: effect canvases and motion recipes render it.
 * It lives in the motion base, so a recipe that needs it does not install the WebGL effects runtime.
 */

const LABELS: Record<"en" | "ko", PauseLabels> = {
  en: { pause: "Pause animation", play: "Play animation" },
  ko: { pause: "애니메이션 일시정지", play: "애니메이션 재생" },
};

export interface PauseLabels {
  /** The toggle's name, the same pressed or not (`aria-pressed` carries the state). */
  pause: string;
  /** The tooltip while paused. */
  play: string;
}

export function pauseLabels(overrides?: Partial<PauseLabels>): PauseLabels {
  return { ...LABELS[formatLocale()], ...overrides };
}

export interface PauseToggleProps extends Omit<React.ComponentProps<typeof Toggle>, "children" | "aria-label"> {
  labels?: Partial<PauseLabels>;
}

/**
 * Pause control for anything that moves on its own for more than 5 s (WCAG 2.2.2): a Base UI Toggle with
 * `aria-pressed`. Pressed means paused. The choice is not stored.
 */
export function PauseToggle({ labels, className, pressed, ...props }: PauseToggleProps) {
  const l = pauseLabels(labels);
  return (
    <Toggle
      data-slot="pause-toggle"
      aria-label={l.pause}
      title={pressed ? l.play : l.pause}
      pressed={pressed}
      className={cn("size-control-md px-0 bg-surface text-fg shadow-sm", className)}
      {...props}
    >
      {pressed ? (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="currentColor">
          <path d="M5 3.5v9a.5.5 0 0 0 .77.42l7-4.5a.5.5 0 0 0 0-.84l-7-4.5A.5.5 0 0 0 5 3.5Z" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="currentColor">
          <rect x="4" y="3" width="3" height="10" rx="0.75" />
          <rect x="9" y="3" width="3" height="10" rx="0.75" />
        </svg>
      )}
    </Toggle>
  );
}
