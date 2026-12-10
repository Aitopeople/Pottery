import type * as React from "react";
import { SceneStage, SceneSteps, ScrollScene, useScene } from "@/components/ui/recipes/scroll-scene";
import type { Binding } from "@/lib/effects";
import { cn } from "@/lib/utils";

export interface StepSceneProps extends Omit<React.ComponentProps<"div">, "id"> {
  /** The scene's id. */
  id: string;
  /**
   * The sticky visual: usually an `<EffectCanvas scene={id}>` whose props come from `useStepBinding`. On wide
   * screens it fills the stage's right three fifths, on narrow ones the whole stage behind the steps.
   */
  visual: React.ReactNode;
  /** `SceneStep`s, each a block of text (and links) that scrolls past the visual. */
  children: React.ReactNode;
  /** Called when the current step changes. */
  onStep?: (id: string, index: number) => void;
}

/**
 * A sticky visual and step text that scrolls past it. Each step selects a preset of the visual's effect
 * props (`useStepBinding`), interpolated between steps by scroll, so the visual changes as the reader moves
 * from one step to the next. Under reduced motion the visual shows the last step's preset and the steps
 * follow as a list.
 */
export function StepScene({ id, visual, children, onStep, className, ...props }: StepSceneProps) {
  return (
    <ScrollScene id={id} onStep={onStep} className={className} {...props}>
      <SceneStage>
        <div className="absolute inset-0 md:left-2/5">{visual}</div>
      </SceneStage>
      <SceneSteps className="md:w-2/5">{children}</SceneSteps>
    </ScrollScene>
  );
}

/** A step's text block: a surface card, so the text never lies on the visual. */
export function StepCard({ className, ...props }: React.ComponentProps<"article">) {
  return <article data-slot="step-card" className={cn("mx-lg flex flex-col gap-sm rounded-lg bg-surface p-lg shadow-md", className)} {...props} />;
}

type ScrollBinding = Extract<Binding, { bind: "scroll" }>;

/**
 * The scroll binding that takes a prop from step `index`'s value to the next step's, over the progress
 * between the two steps becoming current. On the last step (and under reduced motion) it holds the last
 * value. `progress[k]` is where step k becomes current, from `useScene().stepProgress`.
 */
export function stepBinding(scene: string, values: readonly number[], index: number, progress: readonly number[]): ScrollBinding {
  const n = values.length;
  const k = Math.min(Math.max(0, index), Math.max(0, n - 1));
  const v = values[k] ?? 0;
  const p = progress[k] ?? 0;
  const nextV = values[k + 1];
  const nextP = progress[k + 1];
  if (nextV === undefined || nextP === undefined || nextP <= p) return { bind: "scroll", scene, from: [p, p], to: [v, v] };
  return { bind: "scroll", scene, from: [p, nextP], to: [v, nextV], ease: "in-out" };
}

/**
 * A scroll binding for an effect prop from one value per step: `<Waves swirl={useStepBinding([0, 0.8, 0.2])} />`.
 * Render it inside a `StepScene`'s visual (or any `ScrollScene`). The prop must list `scroll` in `bindable`.
 */
export function useStepBinding(values: readonly number[]): ScrollBinding {
  const { id, stepIndex, stepProgress } = useScene();
  return stepBinding(id, values, stepIndex, stepProgress);
}
