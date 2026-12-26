import * as React from "react";
import { isKeyboardFocus, SceneLayer, SceneStage, ScrollScene, scrollToSceneProgress } from "@/components/ui/recipes/scroll-scene";
import { cn } from "@/lib/utils";

/**
 * Under reduced motion the track wraps into rows: nothing scrolls sideways. The stage is a size container,
 * so the track's travel (`-100% + 100cqw`) is the stage's width, not the viewport's with its scrollbar.
 */
const STYLES = `[data-slot="scroll-scene"] [data-horizontal-stage] { container-type: inline-size; }
[data-slot="scroll-scene"][data-layout="scene"] [data-horizontal-track] { min-width: 100cqw; }
[data-slot="scroll-scene"][data-layout="list"] [data-horizontal-track] { width: auto; }
[data-slot="scroll-scene"][data-layout="list"] [data-horizontal-track] > ul { flex-wrap: wrap; }
[data-horizontal-track]:dir(rtl) { --to-x: max(0px, 100% - 100cqw) !important; }
[data-horizontal-item] { width: min(80cqw, 20rem); overflow-wrap: anywhere; }`;

export interface SceneHorizontalProps extends Omit<React.ComponentProps<"div">, "id" | "children" | "title"> {
  /** The scene's id. */
  id: string;
  /** Shown above the track, on the stage. It does not move. */
  title?: React.ReactNode;
  /** `HorizontalItem`s. */
  children: React.ReactNode;
  /** How far the page scrolls through the scene. Default `"300vh"`. */
  length?: string;
}

/**
 * The progress at which an item is centered on the stage: its center minus half the stage, over the track's
 * travel, clamped to 0–1. `left` and `width` are the item's layout box in the track (untransformed).
 */
export function itemProgress(left: number, width: number, trackWidth: number, stageWidth: number): number {
  const travel = trackWidth - stageWidth;
  if (travel <= 0) return 0;
  return Math.min(1, Math.max(0, (left + width / 2 - stageWidth / 2) / travel));
}

/**
 * Vertical scrolling drives a track sideways: the page scrolls down, the items pass from right to left.
 * The track is a `SceneLayer` on `translateX`; the items stay in the tab order and a keyboard focus scrolls
 * the page to where that item is centered. Under reduced motion the items wrap into rows.
 */
export function SceneHorizontal({ id, title, children, length = "300vh", className, onFocus, ...props }: SceneHorizontalProps) {
  const handleFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    onFocus?.(e);
    const item = e.target.closest<HTMLElement>('[data-horizontal-item]');
    const track = item?.parentElement;
    const stage = track?.closest<HTMLElement>('[data-horizontal-stage]');
    if (!item || !track || !stage || e.currentTarget.dataset.layout !== "scene" || !isKeyboardFocus(e.target)) return;
    // Layout read in the focus event, once: the item's box in the track, the track's and the stage's widths.
    const left = getComputedStyle(track).direction === "rtl" ? track.scrollWidth - item.offsetLeft - item.offsetWidth : item.offsetLeft;
    scrollToSceneProgress(e.currentTarget, itemProgress(left, item.offsetWidth, track.scrollWidth, stage.clientWidth));
  };
  return (
    <ScrollScene id={id} length={length} onFocus={handleFocus} className={className} {...props}>
      <style href="pottery-scene-horizontal" precedence="default">
        {STYLES}
      </style>
      <SceneStage data-horizontal-stage="" className="flex flex-col justify-center gap-lg">
        {title && <div className="px-lg">{title}</div>}
        <SceneLayer data-horizontal-track="" rest="from" from={{ x: 0 }} to={{ x: "calc(-100% + 100cqw)" }} className="w-max">
          <ul className="relative flex gap-lg px-lg">{children}</ul>
        </SceneLayer>
      </SceneStage>
    </ScrollScene>
  );
}

/** One item on the track: a list item that keeps its width. */
export function HorizontalItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-horizontal-item="" className={cn("flex shrink-0 flex-col gap-sm rounded-lg bg-surface p-lg shadow-md", className)} {...props} />;
}
