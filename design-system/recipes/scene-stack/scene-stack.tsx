import * as React from "react";
import { isKeyboardFocus, SceneLayer, SceneStage, ScrollScene, scrollToSceneProgress } from "@/components/ui/recipes/scroll-scene";
import { cn } from "@/lib/utils";

export interface SceneStackProps extends Omit<React.ComponentProps<"div">, "id" | "children"> {
  /** The scene's id. */
  id: string;
  /** The cards, in order: `StackCard`s (or any element). The first is on the stage when the scene starts. */
  children: React.ReactNode;
  /** How far the page scrolls through the scene. Default: one viewport per card. */
  length?: string;
}

/** One card's progress range: card `i` of `n` slides in over `[(i-1)/(n-1), i/(n-1)]`. */
export function cardRange(i: number, n: number): [number, number] {
  if (n < 2) return [0, 1];
  return [Math.max(0, (i - 1) / (n - 1)), Math.min(1, i / (n - 1))];
}

/**
 * Cards that stack as the page scrolls: each slides up over the one before, which scales down and darkens
 * behind it (a token overlay's opacity). All of it is `SceneLayer` transform and opacity. Focusing a card's
 * content from the keyboard scrolls to the point where that card is on top. Under reduced motion the cards
 * are a plain list at rest.
 */
export function SceneStack({ id, children, length, className, onFocus, ...props }: SceneStackProps) {
  const cards = React.Children.toArray(children);
  const n = cards.length;
  const handleFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    onFocus?.(e);
    const card = e.target.closest<HTMLElement>("[data-stack-index]");
    if (!card || e.currentTarget.dataset.layout !== "scene" || !isKeyboardFocus(e.target)) return;
    scrollToSceneProgress(e.currentTarget, cardRange(Number(card.dataset.stackIndex), n)[1]);
  };
  return (
    <ScrollScene id={id} length={length ?? `${Math.max(2, n) * 100}vh`} onFocus={handleFocus} className={className} {...props}>
      <SceneStage>
        {cards.map((card, i) => {
          const behind = i < n - 1;
          const next = cardRange(i + 1, n);
          return (
            // Slides in from below the stage; the first card is there from the start.
            <SceneLayer
              key={i}
              data-stack-index={i}
              range={cardRange(i, n)}
              from={i === 0 ? {} : { y: "100svh" }}
              to={i === 0 ? {} : { y: 0 }}
              className="pointer-events-none absolute inset-0"
            >
              <div className="flex size-full items-center justify-center p-xs md:p-lg">
                {/* Pushed back while the next card slides over it; at rest under reduced motion. */}
                <SceneLayer range={next} rest="from" from={behind ? { scale: 1 } : {}} to={behind ? { scale: 0.9 } : {}} className="pointer-events-auto relative w-full md:w-3/5">
                  {card}
                  {behind && (
                    <SceneLayer aria-hidden="true" range={next} rest="from" from={{ opacity: 0 }} to={{ opacity: 1 }} className="pointer-events-none absolute inset-0">
                      <div className="size-full rounded-lg bg-overlay" />
                    </SceneLayer>
                  )}
                </SceneLayer>
              </div>
            </SceneLayer>
          );
        })}
      </SceneStage>
    </ScrollScene>
  );
}

/** A card on the stack: a surface with the design system's radius and shadow. */
export function StackCard({ className, ...props }: React.ComponentProps<"article">) {
  return <article data-slot="stack-card" className={cn("flex flex-col gap-sm rounded-lg bg-surface min-w-0 p-md [overflow-wrap:anywhere] md:p-xl shadow-lg", className)} {...props} />;
}
