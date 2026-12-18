import type * as React from "react";
import { SceneLayer, SceneStage, ScrollScene } from "@/components/ui/recipes/scroll-scene";
import { cn } from "@/lib/utils";

type Heading = "h1" | "h2" | "h3" | "p";

export interface TextScrubProps extends Omit<React.ComponentProps<"div">, "id" | "children"> {
  /** The scene's id. */
  id: string;
  /** The sentence, as plain text. Assistive technology reads it as written. */
  text: string;
  /** The element the sentence is. Default `h2`. */
  as?: Heading;
  /** How far the page scrolls through the scene. Default `"250vh"`. */
  length?: string;
  /** Classes for the sentence (size, width). */
  textClassName?: string;
}

/** Words and the spaces between them, in order; spaces stay as they were written. */
export function splitWords(text: string): { word: string; space: boolean }[] {
  return text
    .split(/(\s+)/)
    .filter((part) => part.length > 0)
    .map((part) => ({ word: part, space: /^\s+$/.test(part) }));
}

/**
 * Word `i` of `n`: when it turns from the muted token to the text token, within 10–85 % of the scene's
 * progress, each word overlapping the next a little.
 */
export function wordRange(i: number, n: number): [number, number] {
  const span = 0.75 / Math.max(1, n);
  const start = 0.1 + i * span;
  return [start, Math.min(0.85, start + span * 1.5)];
}

/**
 * A sentence on a pinned stage whose words go from a muted token to the text token as the page scrolls. The
 * color change is an opacity crossfade between two copies of each word (CSS scroll timelines move only
 * `transform`, `opacity` and `filter`). The words are hidden from assistive technology; a visually hidden
 * copy of the sentence is its accessible text, as written. Under reduced motion every word is in the text
 * token.
 */
export function TextScrub({ id, text, as: Tag = "h2", length = "250vh", textClassName, className, ...props }: TextScrubProps) {
  const parts = splitWords(text);
  const words = parts.filter((p) => !p.space).length;
  let index = 0;
  return (
    <ScrollScene id={id} length={length} className={className} {...props}>
      <SceneStage className="flex items-center justify-center">
        <div className="p-lg">
        <Tag className={cn("text-display-md text-fg [overflow-wrap:anywhere]", textClassName)}>
          <span className="sr-only">{text}</span>
          <span aria-hidden="true">
            {parts.map((part, k) => {
              if (part.space) return part.word;
              const range = wordRange(index++, words);
              return (
                <span key={k} className="relative text-fg-subtle">
                  {part.word}
                  <SceneLayer as="span" range={range} from={{ opacity: 0 }} to={{ opacity: 1 }} className="absolute inset-0">
                    <span className="text-fg">{part.word}</span>
                  </SceneLayer>
                </span>
              );
            })}
          </span>
        </Tag>
        </div>
      </SceneStage>
    </ScrollScene>
  );
}
