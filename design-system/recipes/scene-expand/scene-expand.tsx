import type * as React from "react";
import { Reveal } from "@/components/ui/effects/reveal";
import { SceneLayer, SceneStage, ScrollScene } from "@/components/ui/recipes/scroll-scene";
import { EffectCanvas } from "@/lib/effects";

export interface SceneExpandProps extends Omit<React.ComponentProps<"div">, "id" | "title" | "children"> {
  /** The scene's id: the canvas and the reveal follow it. */
  id: string;
  /** The heading block. It sits on a surface plate, so it never lies on the media. */
  title: React.ReactNode;
  /** The media: effect layers (generators, `grain`…), drawn inside the growing box. */
  children: React.ReactNode;
  /** Names the media for assistive technology (the canvas becomes `role="img"`); leave out if decorative. */
  label?: string;
  /** How far the page scrolls through the scene. Default `"250vh"`. */
  length?: string;
  /** The box at the start, as shares of the stage. Default `[0.72, 0.46]`. */
  start?: readonly [number, number];
  /** The box's corner radius at the start, in CSS px. Default 24. */
  radius?: number;
}

/**
 * A card's media grows to fill the stage as the page scrolls, while the title moves back. The growth is the
 * `reveal` effect (a rounded box opening to the whole canvas), drawn in the shader: nothing animates
 * `clip-path`. Under reduced motion the media shows full-stage and the title sits above it.
 */
export function SceneExpand({ id, title, children, label, length = "250vh", start = [0.72, 0.46], radius = 24, className, ...props }: SceneExpandProps) {
  return (
    <ScrollScene id={id} length={length} className={className} {...props}>
      <SceneStage>
        <EffectCanvas scene={id} label={label} className="absolute inset-0">
          {children}
          <Reveal shape="rounded-box" center={[0.5, 0.42]} start={start} radius={radius} open={{ bind: "scroll", scene: id, from: [0.15, 0.85], to: [0, 1], ease: "in-out" }} />
        </EffectCanvas>
        <SceneLayer range={[0.1, 0.7]} from={{ y: 0, scale: 1 }} to={{ y: "-4vh", scale: 0.86 }} className="absolute inset-x-0 top-0">
          <div className="flex justify-center p-lg">
            <div className="flex flex-col items-center gap-xs rounded-lg bg-surface p-lg text-center shadow-md">{title}</div>
          </div>
        </SceneLayer>
      </SceneStage>
    </ScrollScene>
  );
}
