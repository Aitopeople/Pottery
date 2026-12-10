import type * as React from "react";
import { Grain } from "@/components/ui/effects/grain";
import { SceneStage, ScrollScene } from "@/components/ui/recipes/scroll-scene";
import { EffectCanvas, type Binding, type Ease } from "@/lib/effects";

type ScrollBinding = Extract<Binding, { bind: "scroll" }>;

/**
 * A prop bound to a scene's progress: `to` at the ends of `from` (default the whole scene), eased. For
 * `<ShaderScene layers>`: `<LightRays intensity={sceneBinding("glow", [0.2, 1])} />`.
 */
export function sceneBinding(scene: string, to: [number, number], from: [number, number] = [0, 1], ease: Ease = "linear"): ScrollBinding {
  return { bind: "scroll", scene, from, to, ease };
}

export interface ShaderSceneProps extends Omit<React.ComponentProps<"div">, "id"> {
  /** The scene's id: `sceneBinding(id, …)` and the canvas follow it. */
  id: string;
  /** Effect layers whose props take `sceneBinding(id, …)`: ray intensity, a ripple, a ramp's offset. */
  layers: React.ReactNode;
  /** Names the effect for assistive technology; leave out when it is decorative. */
  label?: string;
  /** Film grain over the effect, 0–0.3; 0 (default) adds none. Grain moves on its own and shows a pause control. */
  grain?: number;
  /** How far the page scrolls through the scene. Default `"250vh"`. */
  length?: string;
  /** What sits on the stage over the effect: put text on a surface, or check its contrast over every frame. */
  children?: React.ReactNode;
}

/**
 * A pinned stage whose shader is driven directly by the scene's progress: the effect's props take scroll
 * bindings on this scene. The runtime reads `scrollY` once per frame and draws only while the page
 * scrolls. Under reduced motion the stage unpins and the canvas shows its end still.
 */
export function ShaderScene({ id, layers, label, grain = 0, length = "250vh", children, className, ...props }: ShaderSceneProps) {
  return (
    <ScrollScene id={id} length={length} className={className} {...props}>
      <SceneStage>
        <EffectCanvas scene={id} label={label} className="absolute inset-0">
          {layers}
          {grain > 0 && <Grain amount={grain} />}
        </EffectCanvas>
        {children}
      </SceneStage>
    </ScrollScene>
  );
}
