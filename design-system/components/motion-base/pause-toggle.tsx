import { Play, Pause } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { Toggle } from "@base-ui/react/toggle";
import { useLabels } from "@/components/ui/pottery-provider";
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

export interface PauseToggleProps extends Omit<React.ComponentProps<typeof Toggle>, "children" | "aria-label" | "className"> {
  labels?: Partial<PauseLabels>;
  /** Placement (`absolute right-sm bottom-sm`, `shrink-0`). Its look is fixed. */
  className?: string;
}

/**
 * Pause control for anything that moves on its own for more than 5 s (WCAG 2.2.2): a Base UI Toggle with
 * `aria-pressed`. Pressed means paused. The choice is not stored.
 *
 * Base UI's Toggle with its own whole class list, not the design system's `Toggle`: `cn` joins classes without
 * merging them, so an icon button's `px-0` and `text-fg` on top of `Toggle`'s `px-sm` and `text-fg-subtle`
 * would conflict.
 */
export function PauseToggle({ labels, className, pressed, ...props }: PauseToggleProps) {
  const l = useLabels(LABELS, labels);
  return (
    <Toggle
      data-slot="pause-toggle"
      aria-label={l.pause}
      title={pressed ? l.play : l.pause}
      pressed={pressed}
      className={cn(
        "inline-flex size-control-md items-center justify-center rounded-md bg-surface text-fg shadow-sm transition-[background-color,scale] duration-instant ease-out hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:not-data-disabled:scale-(--motion-scale-press) data-pressed:bg-surface-muted data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {pressed ? (
        <PotteryIcon name="play" glyph={Play} filled />
      ) : (
        <PotteryIcon name="pause" glyph={Pause} filled />
      )}
    </Toggle>
  );
}
