import type * as React from "react";
import { SceneLayer, ScrollScene } from "@/components/ui/recipes/scroll-scene";
import { cn } from "@/lib/utils";

export interface ParallaxDepthProps extends Omit<React.ComponentProps<"div">, "id"> {
  /** The scene's id. */
  id: string;
  /** Decorative layers, farthest first: shapes and images that carry no information. Hidden from assistive technology. */
  back?: React.ReactNode;
  middle?: React.ReactNode;
  front?: React.ReactNode;
  /** The content: text and controls. It never moves. */
  children: React.ReactNode;
}

/**
 * How far each depth travels while the section passes through the viewport, in `vh`, before
 * `--motion-parallax` (1, or 0 under reduced motion). Nearer layers travel farther.
 */
export const PARALLAX_TRAVEL = { back: 6, middle: 14, front: 24 } as const;

/** A layer's `from`/`to` offsets: centered on its resting place, scaled by the parallax token. */
export function parallaxOffsets(travel: number): { from: { y: string }; to: { y: string } } {
  const half = travel / 2;
  return {
    from: { y: `calc(var(--motion-parallax) * ${half}vh)` },
    to: { y: `calc(var(--motion-parallax) * ${-half}vh)` },
  };
}

/**
 * A section with three decorative DOM layers that move at different rates as it passes through the viewport,
 * on the scene's view timeline. Text and controls never move. The offsets scale with `--motion-parallax`,
 * which is 0 under reduced motion: everything then sits still at its resting place.
 */
export function ParallaxDepth({ id, back, middle, front, children, className, ...props }: ParallaxDepthProps) {
  const depth = (name: keyof typeof PARALLAX_TRAVEL, node: React.ReactNode, z: string) => {
    if (!node) return null;
    const { from, to } = parallaxOffsets(PARALLAX_TRAVEL[name]);
    return (
      <SceneLayer aria-hidden="true" data-depth={name} from={from} to={to} className={cn("pointer-events-none absolute inset-0", z)}>
        {node}
      </SceneLayer>
    );
  };
  return (
    <ScrollScene id={id} mode="pass" className={cn("overflow-clip", className)} {...props}>
      {depth("back", back, "z-0")}
      {depth("middle", middle, "z-0")}
      <div className="relative z-10">{children}</div>
      {depth("front", front, "z-20")}
    </ScrollScene>
  );
}
